import Link from "next/link";
import { asset, collections, products } from "./data";
import { Icon } from "./store-icons";
import { HeroCta } from "./hero-cta";

export function HomeContent() {
  return <>
    <main id="MainContent">
      <section className="bv-banner" aria-label="Your comfort is our mission">
        <img className="bv-banner-image" src={asset("hero-wide.jpg")} alt="" width="1344" height="756" fetchPriority="high" />
        <div className="bv-banner-shade" />
        <div className="bv-banner-content">
          <h2>YOUR COMFORT IS OUR MISSION</h2>
          <HeroCta />
        </div>
      </section>
      <section className="bv-products bv-width">
        <div className="bv-section-heading"><h2>Best Seller</h2><p>Make Your Order Now</p></div>
        <div className="bv-product-grid">
          {products.map(p => <article className="bv-product" key={p.slug}>
            <Link href={`/products/${p.slug}`} className="bv-product-link">
              <div className="bv-product-image">
                <img src={asset(p.image + ".jpg")} alt={p.name} width="533" height="533" loading="lazy" />
                <img className="bv-alternate" src={asset(p.image + "-alt.jpg")} alt="" width="533" height="533" loading="lazy" />
                {p.old && <span className="bv-sale">Sale</span>}
              </div>
              <div className="bv-product-info">
                <h3>{p.name}</h3>
                <div className="bv-price">{p.old && <del>LE {p.old} EGP</del>}<span>LE {p.price} EGP</span></div>
              </div>
            </Link>
          </article>)}
        </div>
        <div className="bv-view-all"><Link className="bv-dark-button" href={`/collections/best-selling`}>View all</Link></div>
      </section>
      <section className="bv-collections bv-width">
        <h2>More Collections</h2>
        <div className="bv-collection-grid">{collections.map(c =>
          <article className="bv-collection" key={c.slug}>
            <Link href={`/collections/${c.slug}`}>
              <div className="bv-collection-image"><img src={asset(c.image)} alt={c.name} width="750" height="750" loading="lazy" /></div>
              <h3>{c.name} <Icon name="arrow" /></h3>
            </Link>
          </article>
        )}</div>
      </section>
    </main>
  </>;
}
