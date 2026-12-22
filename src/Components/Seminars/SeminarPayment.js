import axiosInstance from "../Common/axiosConfig";
import { loadRazorpayScript } from "../PlanManagement/paymentService";
import { RAZORPAY_KEY_ID } from "../PlanManagement/paidPlanConfig";

// Seminar payment flow, exactly as implemented by PaymentController (base /api/payments):
//
//   1. POST /api/payments/purchase/seminar/{seminarId}
//        body  PaymentRequest { amount, mobileNo, customerEmail, customerPhone }
//        reply SeminarPurchaseResponse { orderId, transactionId, seminarId, seminarName, amount,
//                                        orderStatus: "CREATED", paymentStatus: "PENDING" }
//        `orderId` is the Razorpay order id. (`razorpayOrderId` exists on the DTO but is never filled.)
//   2. Razorpay checkout (browser) -> { razorpay_order_id, razorpay_payment_id, razorpay_signature }
//   3. POST /api/payments/verify/seminar
//        body  { orderId, paymentId, signature }
//        reply plain text "Payment Successful" | "Payment Failed"
//        The backend sets the order to SUCCESS or FAILED here. Only SUCCESS orders are counted in the
//        seminar's totalRevenue / totalRegistrations.
//
// An order that is created but never verified (checkout closed or payment failed) stays CREATED / PENDING.

export const SEMINAR_PAYMENT_ENABLED = Boolean(RAZORPAY_KEY_ID);

export async function createSeminarOrder(seminarId, { amount, mobileNo, customerEmail }) {
  // `payments.mobile` is NOT NULL in the backend, so the phone number is always sent.
  const response = await axiosInstance.post(`/api/payments/purchase/seminar/${seminarId}`, {
    amount: Number(amount),
    mobileNo,
    customerPhone: mobileNo,
    customerEmail: customerEmail || undefined,
    paymentStatus: "PENDING",
  });
  return response?.data;
}

export async function verifySeminarPayment({ orderId, paymentId, signature }) {
  const response = await axiosInstance.post("/api/payments/verify/seminar", { orderId, paymentId, signature });
  return String(response?.data ?? "");
}

// Opens Razorpay checkout for the order the backend created. Resolves with Razorpay's response.
// Rejects with an Error; `error.cancelled` is true when the person just closed the window and
// `error.razorpay` carries { orderId, paymentId } when the gateway reported a failed attempt.
const openSeminarCheckout = (purchase, { name, contact, email, description }) =>
  new Promise((resolve, reject) => {
    if (!window.Razorpay) {
      reject(new Error("Razorpay checkout could not be loaded."));
      return;
    }
    const checkout = new window.Razorpay({
      key: RAZORPAY_KEY_ID,
      order_id: purchase.orderId,
      amount: Math.round(Number(purchase.amount) * 100), // rupees -> paise
      currency: "INR",
      name: "Wayabroad",
      description,
      prefill: { name, contact, email },
      handler: (response) => resolve(response),
      modal: {
        ondismiss: () => {
          const error = new Error("Payment cancelled.");
          error.cancelled = true;
          reject(error);
        },
      },
    });
    checkout.on?.("payment.failed", (event) => {
      const error = new Error(event?.error?.description || "Payment failed.");
      error.razorpay = {
        orderId: event?.error?.metadata?.order_id || purchase.orderId,
        paymentId: event?.error?.metadata?.payment_id || "",
      };
      reject(error);
    });
    checkout.open();
  });

/**
 * Whole flow for one registrant. Resolves { orderId, paymentId, transactionId } after the backend has
 * verified the signature. Throws otherwise, with `error.status` = "CANCELLED" | "FAILED" | "ERROR"
 * (and `error.orderId` once an order exists, so the pending order can be quoted to the backend team).
 */
export async function collectSeminarPayment(seminar, payer) {
  if (!SEMINAR_PAYMENT_ENABLED) {
    const error = new Error("Online payment is not set up (VITE_RAZORPAY_KEY_ID is empty).");
    error.status = "ERROR";
    throw error;
  }
  if (!(await loadRazorpayScript())) {
    const error = new Error("Razorpay checkout could not be loaded.");
    error.status = "ERROR";
    throw error;
  }

  const purchase = await createSeminarOrder(seminar.id, {
    amount: seminar.amount,
    mobileNo: payer.phone,
    customerEmail: payer.email,
  });
  if (!purchase?.orderId) {
    const error = new Error("The server did not return a payment order.");
    error.status = "ERROR";
    throw error;
  }

  let razorpayResponse;
  try {
    razorpayResponse = await openSeminarCheckout(purchase, {
      name: payer.name,
      contact: payer.phone,
      email: payer.email,
      description: seminar.seminarTitle,
    });
  } catch (checkoutError) {
    if (checkoutError.cancelled) {
      checkoutError.status = "CANCELLED";
    } else {
      // A failed or abandoned attempt is not reported to the backend: /verify/seminar needs a real
      // signature (payments.signature is unique), so the order simply stays CREATED / PENDING there.
      checkoutError.status = "FAILED";
    }
    checkoutError.orderId = purchase.orderId;
    throw checkoutError;
  }

  const result = await verifySeminarPayment({
    orderId: razorpayResponse.razorpay_order_id,
    paymentId: razorpayResponse.razorpay_payment_id,
    signature: razorpayResponse.razorpay_signature,
  });
  if (!/success/i.test(result)) {
    const error = new Error("Payment verification failed.");
    error.status = "FAILED";
    error.orderId = purchase.orderId;
    throw error;
  }
  return {
    orderId: razorpayResponse.razorpay_order_id,
    paymentId: razorpayResponse.razorpay_payment_id,
    transactionId: purchase.transactionId || "",
  };
}
