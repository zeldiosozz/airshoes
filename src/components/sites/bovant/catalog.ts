import productData from "./catalog/products.json";
import collectionData from "./catalog/collections.json";

export interface Variant {
  id: number;
  title: string;
  available: boolean;
  price: string;
  compareAtPrice: string | null;
  options: (string | null)[];
}
export interface Product {
  handle: string;
  title: string;
  vendor: string;
  createdAt: string;
  description: string;
  images: string[];
  options: { name: string; values: string[] }[];
  variants: Variant[];
}
export interface Collection {
  handle: string;
  title: string;
  description: string;
  image: string | null;
  products: string[];
}

export const catalog: Product[] = productData;
export const catalogCollections: Collection[] = collectionData;
export const findProduct = (handle: string) => catalog.find(p => p.handle === handle);
export const findCollection = (handle: string) => catalogCollections.find(c => c.handle === handle);
export const money = (amount: string | number) => "LE " + Number(amount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " EGP";
export const searchCatalog = (query: string) => {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return words.length ? catalog.filter(p => words.every(w => (p.title + " " + p.vendor + " " + p.handle).toLowerCase().includes(w))) : [];
};
