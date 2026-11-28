import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { products } from "../data/products";
import { useCart } from "../context/CartContext";
import Gallery from "../components/Gallery";
import QtyStepper from "../components/QtyStepper";

const SITE = "https://www.srdials.com";
const DEFAULT_TITLE = "SR Dials | Men's Watches Online in Pakistan";

export default function ProductDetail() {
  const { id } = useParams();
  const { dispatch } = useCart();
  const navigate = useNavigate();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const product = products.find((p) => String(p.id) === id);

  // 1) page title, description and canonical address for this watch
  useEffect(() => {
    if (!product) return;
    document.title = `${product.name} | SR Dials`;

    const setMeta = (selector, attr, value) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute(attr, value);
    };
    setMeta(
      'meta[name="description"]',
      "content",
      `${product.name} - ${product.description}`.slice(0, 155)
    );
    setMeta('link[rel="canonical"]', "href", `${SITE}/product/${product.id}`);

    return () => {
      document.title = DEFAULT_TITLE;
      setMeta('link[rel="canonical"]', "href", `${SITE}/`);
    };
  }, [product]);

  // 2) product data for Google (name, photo, price)
  useEffect(() => {
    if (!product || !product.price) return;
    const data = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      description: product.description,
      image: `${SITE}${product.image}`,
      offers: {
        "@type": "Offer",
        url: `${SITE}/product/${product.id}`,
        priceCurrency: "PKR",
        price: product.price,
        availability: "https://schema.org/InStock",
      },
    };
    const s = document.createElement("script");
    s.type = "application/ld+json";
    s.text = JSON.stringify(data);
    document.head.appendChild(s);
    return () => s.remove();
  }, [product]);

  if (!product)
    return (
      <p>
        Product not found. <Link to="/">Back to shop</Link>
      </p>
    );

  const unavailable = !product.price; // price 0 = not ready to sell

  const addToCart = () => {
    dispatch({ type: "ADD", product, qty });
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  const buyNow = () =>
    navigate("/checkout", { state: { buyNow: { product, qty } } });

  const discount =
    product.oldPrice && product.oldPrice > product.price
      ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
      : 0;

  return (
    <div className="detail">
      <Gallery product={product} />

      <div className="info">
        <h1>{product.name}</h1>

        <p className="price big">
          {unavailable ? "Price coming soon" : `Rs. ${product.price.toLocaleString()}`}
          {product.oldPrice > product.price && (
            <>
              <span className="old">Rs. {product.oldPrice.toLocaleString()}</span>
              <span className="off">{discount}% OFF</span>
            </>
          )}
        </p>

        <p className="label">Quantity</p>
        <QtyStepper value={qty} onChange={setQty} />

        <button className="btn-outline" onClick={addToCart} disabled={unavailable}>
          {added ? "Added to cart ✓" : "Add to cart"}
        </button>
        <button className="btn-solid" onClick={buyNow} disabled={unavailable}>
          Buy it now
        </button>

        <p className="note">Cash on Delivery · Delivery in 4-5 working days</p>

        <p className="desc">{product.description}</p>

        {product.specs?.length > 0 && (
          <table className="specs">
            <tbody>
              {product.specs.map(([k, v]) => (
                <tr key={k}>
                  <th>{k}</th>
                  <td>{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}