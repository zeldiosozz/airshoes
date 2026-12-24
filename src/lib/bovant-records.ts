import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { appendFile, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

const directory = path.join(process.cwd(), ".bovant-data");
interface Account { id: string; name: string; email: string; salt: string; hash: string }
interface Session { tokenHash: string; accountId: string; expires: number }
interface Accounts { accounts: Account[]; sessions: Session[] }
let queue: Promise<unknown> = Promise.resolve();

function serialized<T>(work: () => Promise<T>): Promise<T> {
  const next = queue.then(work, work);
  queue = next.catch(() => undefined);
  return next;
}
async function ensureDirectory() { await mkdir(directory, { recursive: true, mode: 0o700 }); }
async function accounts(): Promise<Accounts> {
  try { return JSON.parse(await readFile(path.join(directory, "accounts.json"), "utf8")) as Accounts; }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { accounts: [], sessions: [] };
    throw error;
  }
}
async function saveAccounts(data: Accounts) {
  await ensureDirectory();
  const file = path.join(directory, "accounts.json");
  await writeFile(file + ".tmp", JSON.stringify(data), { mode: 0o600 });
  await rename(file + ".tmp", file);
}
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
export async function authenticate(email: string, password: string, name?: string) {
  return serialized(async () => {
    const db = await accounts();
    let account = db.accounts.find(a => a.email === email);
    if (name !== undefined) {
      if (account) return null;
      const salt = randomBytes(16).toString("hex");
      account = { id: randomBytes(16).toString("hex"), name, email, salt, hash: scryptSync(password, salt, 64).toString("hex") };
      db.accounts.push(account);
    } else {
      if (!account) return null;
      const supplied = scryptSync(password, account.salt, 64);
      const stored = Buffer.from(account.hash, "hex");
      if (supplied.length !== stored.length || !timingSafeEqual(supplied, stored)) return null;
    }
    const token = randomBytes(32).toString("hex");
    db.sessions = db.sessions.filter(s => s.expires > Date.now());
    db.sessions.push({ tokenHash: hashToken(token), accountId: account.id, expires: Date.now() + 30 * 86400000 });
    await saveAccounts(db);
    return { token, account: { id: account.id, name: account.name, email: account.email } };
  });
}
export async function sessionAccount(token?: string) {
  if (!token) return null;
  const db = await accounts();
  const session = db.sessions.find(s => s.tokenHash === hashToken(token) && s.expires > Date.now());
  const account = db.accounts.find(a => a.id === session?.accountId);
  return account ? { id: account.id, name: account.name, email: account.email } : null;
}
export async function endSession(token?: string) {
  if (!token) return;
  await serialized(async () => {
    const db = await accounts();
    db.sessions = db.sessions.filter(s => s.tokenHash !== hashToken(token));
    await saveAccounts(db);
  });
}
export async function record(kind: "contacts" | "orders", value: unknown) {
  await ensureDirectory();
  await appendFile(path.join(directory, kind + ".jsonl"), JSON.stringify(value) + "\n", { mode: 0o600 });
}
export async function accountOrders(id: string) {
  try {
    const file = await readFile(path.join(directory, "orders.jsonl"), "utf8");
    return file.split("\n").filter(Boolean).map(line => JSON.parse(line) as { id: string; accountId?: string; total: number; date: string })
      .filter(order => order.accountId === id).map(({ id: orderId, total, date }) => ({ id: orderId, total, date }));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}
