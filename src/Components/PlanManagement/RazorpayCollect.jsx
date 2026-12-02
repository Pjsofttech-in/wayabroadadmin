import React, { useState } from "react";
import { Alert, Box, Button, Grid, TextField, Typography } from "@mui/material";
import { message } from "antd";
import { createOrder, loadRazorpayScript, openCheckout, verifyPayment } from "./paymentService";
import { RAZORPAY_KEY_ID } from "./paidPlanConfig";
import { formatINR, getApiError } from "./paidPlanUtils";

// Optional online collection: create order -> Razorpay checkout -> verify.
// Calls onPaid({ paymentId, orderId }) after a verified payment.
export default function RazorpayCollect({ amountPayable, paymentMode, email, userId, onPaid }) {
  const [mobileNo, setMobileNo] = useState("");
  const [busy, setBusy] = useState(false);
  const [paidId, setPaidId] = useState("");

  if (!RAZORPAY_KEY_ID) {
    return (
      <Alert severity="info" sx={{ mt: 2 }}>
        Online payment is not set up (<code>VITE_RAZORPAY_KEY_ID</code> is empty). Enter the transaction ID of a payment you already received instead.
      </Alert>
    );
  }

  const pay = async () => {
    if (!userId) { message.error("Select an institute first."); return; }
    if (!(amountPayable > 0)) { message.error("Enter an amount greater than 0 first."); return; }
    if (!paymentMode) { message.error("Select a payment mode first."); return; }
    if (!/^\d{10}$/.test(mobileNo)) { message.error("Enter a valid 10-digit mobile number."); return; }

    setBusy(true);
    try {
      if (!(await loadRazorpayScript())) throw new Error("Razorpay checkout could not be loaded.");
      const order = await createOrder({ amount: amountPayable, mobileNo, paymentStatus: "PENDING", paymentMode, userId });
      if (!order?.id) throw new Error("The server did not return a Razorpay order.");

      const response = await openCheckout(order, { contact: mobileNo, email, description: "Paid plan subscription" });
      const result = await verifyPayment({
        orderId: response.razorpay_order_id,
        paymentId: response.razorpay_payment_id,
        signature: response.razorpay_signature,
      });
      if (!/success/i.test(String(result))) throw new Error("Payment verification failed.");

      setPaidId(response.razorpay_payment_id);
      onPaid?.({ paymentId: response.razorpay_payment_id, orderId: response.razorpay_order_id });
      message.success("Payment successful");
    } catch (e) {
      console.error("Razorpay payment failed:", e);
      message.error(e?.response ? getApiError(e) : e.message || "Payment failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box sx={{ mt: 2, p: 2, border: "1px dashed #b0bec5", borderRadius: 2 }}>
      <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>Collect payment online (Razorpay)</Typography>
      <Grid container spacing={2} alignItems="center">
        <Grid item xs={12} md={6}>
          <TextField fullWidth size="small" label="Payer mobile number" value={mobileNo} disabled={busy}
            onChange={(e) => setMobileNo(e.target.value.replace(/\D/g, "").slice(0, 10))} />
        </Grid>
        <Grid item xs={12} md={6}>
          <Button fullWidth variant="contained" color="success" onClick={pay} disabled={busy || Boolean(paidId)}>
            {busy ? "Processing..." : `Pay ${formatINR(amountPayable)}`}
          </Button>
        </Grid>
      </Grid>
      {paidId && <Alert severity="success" sx={{ mt: 1 }}>Payment verified. Payment ID {paidId} was filled in as the Transaction ID. Now click Record Subscription.</Alert>}
    </Box>
  );
}
