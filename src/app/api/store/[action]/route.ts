import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { findProduct } from "@/components/sites/bovant/catalog";
import { accountOrders, authenticate, endSession, record, sessionAccount } from "@/lib/bovant-records";

type Context = { params: Promise<{ action: string }> };
const cookie = "bovant_session";
const emailValid = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const text = (value: unknown, max = 500) => typeof value === "string" ? value.trim().slice(0, max) : "";
const fail = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

export async function GET(request: NextRequest, { params }: Context) {
  if ((await params).action !== "session") return fail("Not found", 404);
  const account = await sessionAccount(request.cookies.get(cookie)?.value);
  return NextResponse.json({ account, orders: account ? await accountOrders(account.id) : [] });
}

export async function POST(request: NextRequest, { params }: Context) {
  if (Number(request.headers.get("content-length") || 0) > 100000) return fail("Request too large", 413);
  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return fail("Invalid request");
    body = parsed as Record<string, unknown>;
  } catch { return fail("Invalid request"); }
  const action = (await params).action;
  const token = request.cookies.get(cookie)?.value;
  if (action === "logout") {
    await endSession(token);
    const response = NextResponse.json({ ok: true });
    response.cookies.delete(cookie);
    return response;
  }
  if (action === "register" || action === "login") {
    const email = text(body.email, 254).toLowerCase();
    const password = typeof body.password === "string" ? body.password : "";
    const name = text(body.name, 100);
    if (!emailValid(email) || password.length < 8 || password.length > 128 || (action === "register" && !name))
      return fail("Enter a valid email and a password of at least 8 characters.");
    const result = await authenticate(email, password, action === "register" ? name : undefined);
    if (!result) return fail(action === "register" ? "An account with that email already exists." : "Email or password is incorrect.", 401);
    const response = NextResponse.json({ account: result.account });
    response.cookies.set(cookie, result.token, { httpOnly: true, sameSite: "lax", secure: request.nextUrl.protocol === "https:", path: "/", maxAge: 30 * 86400 });
    return response;
  }
  if (action === "contact") {
    const email = text(body.email, 254).toLowerCase();
    const comment = text(body.comment, 5000);
    if (!emailValid(email) || !comment) return fail("Enter a valid email and a comment.");
    await record("contacts", { name: text(body.name, 100), email, phone: text(body.phone, 50), comment, date: new Date().toISOString() });
    return NextResponse.json({ ok: true });
  }
  if (action === "checkout") {
    const name = text(body.name, 100), email = text(body.email, 254).toLowerCase();
    const address = text(body.address, 300), city = text(body.city, 100), phone = text(body.phone, 50);
    if (!name || !emailValid(email) || !address || !city || !phone || !Array.isArray(body.lines) || !body.lines.length)
      return fail("Complete all delivery fields and add an item to your cart.");
    const items = [];
    for (const raw of body.lines.slice(0, 100)) {
      if (!raw || typeof raw !== "object") return fail("Invalid cart.");
      const line = raw as Record<string, unknown>;
      const product = findProduct(text(line.handle, 200));
      const variant = product?.variants.find(v => v.id === line.variantId && v.available);
      const quantity = Number(line.quantity);
      if (!product || !variant || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) return fail("An item is unavailable.");
      items.push({ handle: product.handle, title: product.title, variant: variant.title, quantity, price: Number(variant.price) });
    }
    const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const account = await sessionAccount(token);
    const id = randomBytes(4).toString("hex").toUpperCase();
    await record("orders", { id, accountId: account?.id, name, email, address, city, phone, items, total, date: new Date().toISOString(), payment: "cash-on-delivery" });
    return NextResponse.json({ id, total });
  }
  return fail("Not found", 404);
}
