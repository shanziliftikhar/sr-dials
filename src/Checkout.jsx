import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import emailjs from "@emailjs/browser";
import { useCart } from "./context/CartContext";
const FORMSPREE_FORMS = [
 "https://formspree.io/f/xrppvlaz",
 "https://formspree.io/f/mnpdyadp",
];
const EMAILJS_SERVICE = "service_6la6a27";
const EMAILJS_TEMPLATE = "template_ndaqsxp";
const EMAILJS_KEY = "Jmo0xcRTi2jX0zCzA";
const SHIPPING_CHARGE = 250;

const createOrderId = () => "SR" + Date.now().toString().slice(-8);

export default function Checkout() {
  const { cart, dispatch } = useCart();
  const buyNow = useLocation().state?.buyNow;
  const items = buyNow ? [{ ...buyNow.product, qty: buyNow.qty }] : cart;
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const total = subtotal + SHIPPING_CHARGE;
  const [form, setForm] = useState({
    name: "", phone: "", email: "", address: "", city: "",
  });
  const [status, setStatus] = useState("idle"); // idle | sending | done | error
  const [orderId, setOrderId] = useState("");
  const [emailSent, setEmailSent] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  // Meta Pixel: InitiateCheckout once when checkout opens with items
  const checkoutTracked = useRef(false);
  useEffect(() => {
    if (checkoutTracked.current || items.length === 0) return;
    checkoutTracked.current = true;
    window.fbq?.("track", "InitiateCheckout", {
      value: total,
      currency: "PKR",
      num_items: items.reduce((n, i) => n + i.qty, 0),
      content_ids: items.map((i) => String(i.id)),
      content_type: "product",
    });
  }, [items, total]);

  const submit = async (e) => {
    e.preventDefault();
    setStatus("sending");
    setErrorMessage("");

    const id = createOrderId();
    const itemsText = items
      .map((i) => `${i.name} x${i.qty} = Rs.${i.price * i.qty}`)
      .join("\n");
    const itemsHtml = items
      .map((i) => `${i.name} x${i.qty} = Rs.${(i.price * i.qty).toLocaleString()}`)
      .join("<br>");

    try {
      // 1) send the order to both Formspree forms
      const orderData = JSON.stringify({
        orderId: id, ...form, items: itemsText, total, payment: "Cash on Delivery",
      });
      const failures = await Promise.all(
        FORMSPREE_FORMS.map(async (url) => {
          const formId = url.split("/").pop();
          try {
            const response = await fetch(url, {
              method: "POST",
              headers: { "Content-Type": "application/json", Accept: "application/json" },
              body: orderData,
            });
            return response.ok ? null : `${formId}: HTTP ${response.status}`;
          } catch (error) {
            console.error(`Formspree submission failed for ${formId}:`, error);
            return `${formId}: network error`;
          }
        })
      );
      const failedForms = failures.filter(Boolean);
      if (failedForms.length > 0) {
        throw new Error(
          `Could not confirm submission to ${failedForms.join(", ")}. Check Formspree submissions before retrying.`
        );
      }

      // 2) send the confirmation email to the CUSTOMER
      //    if this fails, the order is still placed
      try {
        await emailjs.send(
          EMAILJS_SERVICE,
          EMAILJS_TEMPLATE,
          {
            to_email: form.email,
            customer_name: form.name,
            order_id: id,
            items: itemsHtml,
            shipping: SHIPPING_CHARGE.toLocaleString(),
            total: total.toLocaleString(),
            address: form.address,
            city: form.city,
          },
          { publicKey: EMAILJS_KEY }
        );
        setEmailSent(true);
      } catch (mailErr) {
        console.error("Email failed:", mailErr);
        alert("Email error: " + (mailErr?.text || mailErr?.message || JSON.stringify(mailErr)));
      }

      // Meta Pixel: Purchase (cash-on-delivery order placed)
      window.fbq?.(
        "track",
        "Purchase",
        {
          value: total,
          currency: "PKR",
          num_items: items.reduce((n, i) => n + i.qty, 0),
          content_ids: items.map((i) => String(i.id)),
          content_type: "product",
        },
        { eventID: id }
      );

      setOrderId(id);
      if (!buyNow) dispatch({ type: "CLEAR" });
      setStatus("done");
    } catch (error) {
      setErrorMessage(error.message || "Could not confirm both Formspree submissions.");
      setStatus("error");
    }
  };

  if (status === "done")
    return (
      <div>
        <h1>Thank you! 🎉</h1>
        <p>Your order <b>{orderId}</b> has been confirmed.</p>
        {emailSent && (
          <>
            <p>A confirmation email has been sent to {form.email}.</p>
            <p>If you don't see it, please check your Spam folder.</p>
          </>
        )}
        <p>Delivery in 4-5 working days.</p>
        <br />
        <Link to="/" className="btn-solid checkout-continue">Continue shopping</Link>
      </div>
    );

  if (items.length === 0)
    return (
      <p>
        Your cart is empty. <Link to="/">Shop watches</Link>
      </p>
    );

  return (
    <form className="form" onSubmit={submit}>
      <h1>Checkout</h1>
      <div className="summary">
        {items.map((item) => (
          <div className="sum-row" key={item.id}>
            <img src={item.image} alt={item.name} />
            <span>{item.name} × {item.qty}</span>
            <b>Rs. {(item.price * item.qty).toLocaleString()}</b>
          </div>
        ))}
      </div>
      <div className="checkout-totals">
        <div className="cart-summary-row">
          <span>Subtotal</span>
          <strong>Rs. {subtotal.toLocaleString()}</strong>
        </div>
        <div className="cart-summary-row">
          <span>Standard shipping</span>
          <strong>Rs. {SHIPPING_CHARGE.toLocaleString()}</strong>
        </div>
      </div>
      <input name="name" placeholder="Full name" required onChange={change} />
      <input name="phone" placeholder="Phone number" required onChange={change} />
      <input name="email" type="email" placeholder="Email (for order confirmation)" required onChange={change} />
      <textarea name="address" placeholder="Full address" required onChange={change} />
      <input name="city" placeholder="City" required onChange={change} />
      <h3>Total: Rs. {total.toLocaleString()} (Cash on Delivery)</h3>
      <button disabled={status === "sending"}>
        {status === "sending" ? "Placing order..." : "Place Order"}
      </button>
      {status === "error" && <p className="error">{errorMessage}</p>}
    </form>
  );
}
