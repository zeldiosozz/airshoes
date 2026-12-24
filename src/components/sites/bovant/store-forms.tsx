"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { findProduct, money } from "./catalog";
import { useStore } from "./store-context";

async function post(action: string, data: unknown) {
  const response = await fetch("/api/store/" + action, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Something went wrong. Please try again.");
  return result;
}
function fields(form: HTMLFormElement) { return Object.fromEntries(new FormData(form).entries()); }
function Field({ name, label, type = "text", required = false, autoComplete, minLength }: {
  name: string; label: string; type?: string; required?: boolean; autoComplete?: string; minLength?: number;
}) {
  return <div className="bv-field"><input id={`bv-field-${name}`} name={name} type={type} required={required} autoComplete={autoComplete} minLength={minLength} placeholder=" " />
    <label htmlFor={`bv-field-${name}`}>{label}{required && " *"}</label></div>;
}

export function ContactForm() {
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true); setMessage(""); setSuccess(false);
    try {
      await post("contact", fields(form));
      setSuccess(true); setMessage("Thanks for contacting us. We have received your message."); form.reset();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Please try again."); }
    finally { setBusy(false); }
  }
  return <form className="bv-contact-form" onSubmit={submit}>
    {message && <p role={success ? "status" : "alert"} className="bv-form-message">{message}</p>}
    <div className="bv-field-row"><Field name="name" label="Name" autoComplete="name" /><Field name="email" label="Email" type="email" required autoComplete="email" /></div>
    <Field name="phone" label="Phone number" type="tel" autoComplete="tel" />
    <div className="bv-field"><textarea id="bv-comment" name="comment" required placeholder=" " rows={4} /><label htmlFor="bv-comment">Comment</label></div>
    <button className="bv-dark-button" disabled={busy}>{busy ? "Sending…" : "Send"}</button>
  </form>;
}

interface Account { name: string; email: string }
interface Order { id: string; total: number; date: string }
export function AccountPage() {
  const [account, setAccount] = useState<Account | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [register, setRegister] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function refresh() {
    const response = await fetch("/api/store/session", { cache: "no-store" });
    const result = await response.json();
    setAccount(result.account); setOrders(result.orders);
  }
  useEffect(() => {
    let active = true;
    fetch("/api/store/session", { cache: "no-store" }).then(r => r.json()).then(result => {
      if (active) { setAccount(result.account); setOrders(result.orders); }
    }).catch(() => { if (active) setMessage("Unable to load your account."); });
    return () => { active = false; };
  }, []);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setMessage("");
    try { await post(register ? "register" : "login", fields(e.currentTarget)); await refresh(); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Please try again."); }
    finally { setBusy(false); }
  }
  async function logout() { await post("logout", {}); await refresh(); setMessage(""); }
  return <main id="MainContent" className="bv-form-page">
    <h1 className="bv-page-title">{account ? "Account" : register ? "Create account" : "Login"}</h1>
    {account ? <div className="bv-account-details">
      <p>Welcome, {account.name}</p><p>{account.email}</p><button className="bv-outline-button" onClick={logout}>Log out</button>
      <h2>Order history</h2>
      {orders.length ? orders.map(order => <p key={order.id}>Order #{order.id} · {new Date(order.date).toLocaleDateString()} · {money(order.total)}</p>) : <p>You haven&apos;t placed any orders yet.</p>}
      <Link href="/collections/all" className="bv-dark-button">Continue shopping</Link>
    </div> : <form className="bv-contact-form" onSubmit={submit} key={String(register)}>
      {message && <p role="alert" className="bv-form-message">{message}</p>}
      {register && <Field name="name" label="Name" required autoComplete="name" />}
      <Field name="email" label="Email" type="email" required autoComplete="email" />
      <Field name="password" label="Password" type="password" required minLength={8} autoComplete={register ? "new-password" : "current-password"} />
      <button className="bv-dark-button" disabled={busy}>{register ? "Create account" : "Log in"}</button>
      <button type="button" className="bv-text-button" onClick={() => { setRegister(r => !r); setMessage(""); }}>{register ? "Already have an account? Log in" : "Create account"}</button>
    </form>}
  </main>;
}

export function CartPage() {
  const { lines, updateQuantity } = useStore();
  const items = lines.flatMap(line => {
    const product = findProduct(line.handle);
    const variant = product?.variants.find(v => v.id === line.variantId);
    return product && variant ? [{ ...line, product, variant }] : [];
  });
  const total = items.reduce((sum, item) => sum + Number(item.variant.price) * item.quantity, 0);
  return <main id="MainContent" className="bv-width bv-inner-page">
    <h1 className="bv-page-title">Your cart</h1>
    {!items.length ? <div className="bv-empty-cart"><h2>Your cart is empty</h2><Link href="/collections/all" className="bv-dark-button">Continue shopping</Link></div> : <>
      <div className="bv-cart-page-items">{items.map(({ product, variant, quantity }) => <div className="bv-cart-page-row" key={variant.id}>
        <Link href={`/products/${product.handle}`}>{product.images[0] && <img src={product.images[0]} alt={product.title} />}</Link>
        <div><Link href={`/products/${product.handle}`}>{product.title}</Link><p>{variant.title}</p><p>{money(variant.price)}</p>
          <div className="bv-quantity"><button aria-label="Decrease quantity" onClick={() => updateQuantity(variant.id, quantity - 1)}>−</button><span>{quantity}</span><button aria-label="Increase quantity" onClick={() => updateQuantity(variant.id, quantity + 1)}>+</button></div>
          <button className="bv-text-button" onClick={() => updateQuantity(variant.id, 0)}>Remove</button></div>
        <span>{money(Number(variant.price) * quantity)}</span>
      </div>)}</div>
      <div className="bv-cart-page-total"><p>Subtotal {money(total)}</p><Link href="/checkout" className="bv-dark-button">Check out</Link></div>
    </>}
  </main>;
}

export function CheckoutPage() {
  const { lines, clearCart } = useStore();
  const [order, setOrder] = useState<{ id: string; total: number } | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const items = lines.flatMap(line => {
    const product = findProduct(line.handle);
    const variant = product?.variants.find(v => v.id === line.variantId);
    return product && variant ? [{ ...line, product, variant }] : [];
  });
  const total = items.reduce((sum, item) => sum + Number(item.variant.price) * item.quantity, 0);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setMessage("");
    try {
      const result = await post("checkout", { ...fields(e.currentTarget), lines });
      setOrder(result); clearCart();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Please try again."); }
    finally { setBusy(false); }
  }
  return <main id="MainContent" className="bv-form-page">
    <h1 className="bv-page-title">{order ? "Order confirmed" : "Checkout"}</h1>
    {order ? <div><p>Order #{order.id} has been recorded locally.</p><p>Total {money(order.total)}</p><Link href="/" className="bv-dark-button">Continue shopping</Link></div>
      : !items.length ? <div><p>Your cart is empty.</p><Link href="/collections/all" className="bv-dark-button">Continue shopping</Link></div>
      : <>
        <div className="bv-checkout-summary">{items.map(({ product, variant, quantity }) => <p key={variant.id}>{product.title} × {quantity} <span>{money(Number(variant.price) * quantity)}</span></p>)}<strong>Total {money(total)}</strong></div>
        <form className="bv-contact-form" onSubmit={submit}>
          <h2>Delivery information</h2>{message && <p role="alert">{message}</p>}
          <Field name="email" label="Email" type="email" required autoComplete="email" />
          <Field name="name" label="Full name" required autoComplete="name" />
          <Field name="phone" label="Phone number" type="tel" required autoComplete="tel" />
          <Field name="address" label="Address" required autoComplete="street-address" />
          <Field name="city" label="City" required autoComplete="address-level2" />
          <p>Payment method: Cash on delivery</p>
          <button className="bv-dark-button" disabled={busy}>{busy ? "Placing order…" : "Place order"}</button>
          <Link href="/cart" className="bv-text-button">Return to cart</Link>
        </form>
      </>}
  </main>;
}
