import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { products } from "../data/products";
import { useCart } from "../context/CartContext";
import Gallery from "../components/gallery";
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

  useEffect(() => {
    if (!product) return;

    const setMeta = (selector, attr, value) => {
      let element = document.querySelector(selector);
      if (!element) {
        element = document.createElement("meta");
        const match = selector.match(/\[(name|property)="([^"]+)"\]/);
        if (match) element.setAttribute(match[1], match[2]);
        document.head.appendChild(element);
      }
      element.setAttribute(attr, value);
    };

    const setLink = (rel, href) => {
      let element = document.querySelector(`link[rel="${rel}"]`);
      if (!element) {
        element = document.createElement("link");
        element.setAttribute("rel", rel);
        document.head.appendChild(element);
      }
      element.setAttribute("href", href);
    };

    const title = `${product.name} | SR Dials`;
    const description = `${product.name} - ${product.description}`.slice(0, 155);
    const url = `${SITE}/product/${product.id}`;
    const image = `${SITE}${product.image.startsWith("/") ? product.image : `/${product.image}`}`;

    document.title = title;
    setMeta('meta[name="description"]', "content", description);
    setMeta('meta[property="og:type"]', "content", "product");
    setMeta('meta[property="og:site_name"]', "content", "SR Dials");
    setMeta('meta[property="og:title"]', "content", title);
    setMeta('meta[property="og:description"]', "content", description);
    setMeta('meta[property="og:url"]', "content", url);
    setMeta('meta[property="og:image"]', "content", image);
    setMeta('meta[name="twitter:card"]', "content", "summary_large_image");
    setMeta('meta[name="twitter:title"]', "content", title);
    setMeta('meta[name="twitter:description"]', "content", description);
    setMeta('meta[name="twitter:image"]', "content", image);
    setLink("canonical", url);

    const schema = document.createElement("script");
    schema.type = "application/ld+json";
    schema.dataset.productSeo = product.id;
    schema.text = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      description: product.description,
      image,
      offers: {
        "@type": "Offer",
        url,
        priceCurrency: "PKR",
        price: product.price,
        availability: product.price
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      },
    });
    document.head.appendChild(schema);

    return () => {
      document.title = DEFAULT_TITLE;
      setLink("canonical", `${SITE}/`);
      schema.remove();
    };
  }, [product]);

  // Meta Pixel: ViewContent when a product page opens
  useEffect(() => {
    if (!product) return;
    window.fbq?.("track", "ViewContent", {
      content_ids: [String(product.id)],
      content_name: product.name,
      content_type: "product",
      value: product.price || 0,
      currency: "PKR",
    });
  }, [product]);

  if (!product)
    return (
      <p>
        Product not found. <Link to="/">Back to shop</Link>
      </p>
    );

  const discount =
    product.oldPrice && product.oldPrice > product.price
      ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
      : 0;
  const unavailable = !product.price;

  const addToCart = () => {
    dispatch({ type: "ADD", product, qty });
    // Meta Pixel: AddToCart
    window.fbq?.("track", "AddToCart", {
      content_ids: [String(product.id)],
      content_name: product.name,
      content_type: "product",
      value: product.price * qty,
      currency: "PKR",
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  const buyNow = () =>
    navigate("/checkout", { state: { buyNow: { product, qty } } });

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

        <p className="desc">{product.description}</p>

        <button className="btn-outline" onClick={addToCart} disabled={unavailable}>
          {added ? "Added to cart ✓" : "Add to cart"}
        </button>
        <button className="btn-solid" onClick={buyNow} disabled={unavailable}>
          Buy it now
        </button>

        <p className="note">Cash on Delivery · Delivery in 4-5 working days</p>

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
