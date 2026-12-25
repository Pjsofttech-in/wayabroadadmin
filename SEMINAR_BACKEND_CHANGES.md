# Seminar backend changes needed

- Protect `GET /form-submission?formType=SEMINAR` and enforce role/email/branch
  scoping. The endpoint currently exposes registrations publicly, including
  personal information. The admin frontend uses it to count saved registrations
  and show the registrations list.
- Derive the paid seminar amount from the seminar record on the server. The
  payment request currently takes its amount from the browser, which can be
  modified by the caller.
- Keep the paid `totalRegistrations` count limited to successful paid online
  orders; it must not include free seminar registrations. The frontend counts
  saved registrations from `/form-submission` separately.
- Make paid registration persistence recoverable and idempotent by payment/order
  ID. If payment verification succeeds but saving `/form-submission` fails, the
  frontend can retry the registration without creating another payment order
  while the dialog remains open, but that in-memory recovery is lost on reload
  or navigation.
