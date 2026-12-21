import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { matchesProductSearch, productPath, useCatalog } from "../lib/catalog.js";
import SearchField from "./SearchField.jsx";

export default function ProductSearch({ onClose }) {
  const [value, setValue] = useState("");
  const navigate = useNavigate();
  const { products, loading, error } = useCatalog();
  const query = value.trim();
  const matches = query ? products.filter((product) => matchesProductSearch(product, query)).slice(0, 5) : [];

  function submit(event) {
    event.preventDefault();
    if (!query) return;
    onClose();
    navigate("/collections/all?search=" + encodeURIComponent(query));
  }

  return (
    <div className="store-search-panel">
      <div className="store-search-heading"><h2 id="store-search-title">Search products</h2>
        <button type="button" className="store-search-clear" aria-label="Close search" onClick={onClose}>&times;</button></div>
      <form className="store-search-form" role="search" onSubmit={submit}>
        <SearchField autoFocus label="Search products" placeholder="Product, brand, category or SKU" value={value} onChange={setValue} maxLength={200} />
        <button className="store-search-submit" type="submit" disabled={!query}>Search</button>
      </form>
      {query && (
        loading ? <p role="status">Looking for products...</p> :
        error ? <p role="status">Suggestions are unavailable.</p> :
        matches.length ? <ul className="store-search-results" aria-label="Product suggestions">
          {matches.map((product) => <li key={product.id}><Link to={productPath(product)} onClick={onClose}>
            {product.image && <img src={product.image} alt={product.name} />}
            <span><strong>{product.name}</strong><small>{product.brand}</small></span>
          </Link></li>)}
        </ul> : <p role="status">No matching products.</p>
      )}
    </div>
  );
}
