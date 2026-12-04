import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { fetchServices } from "../features/servicesSlice";
import { addToCart } from "../features/cartSlice";
import useDebounce from "../hooks/useDebounce";
import Loader from "../components/Loader";
import ErrorMessage from "../components/ErrorMessage";
import { money } from "../utils/helpers";

const ICONS = ["👕", "🧥", "🧺", "👔"];

export default function StoreHome() {
  const dispatch = useDispatch();
  const { items, loading, error } = useSelector((state) => state.services);
  const user = useSelector((state) => state.auth.user);

  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("name_asc");
  const debouncedSearch = useDebounce(search);

  const load = () => dispatch(fetchServices({ search: debouncedSearch, sort, limit: 100 }));

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, sort]);

  const canOrder = !user || user.role === "customer";

  return (
    <>
      <title>Fresh Laundry</title>

      <section className="shop-hero">
        <div>
          <p className="shop-tag">LAUNDRY MADE EASY</p>
          <h1>
            Fresh Clothes.
            <br />
            More Free Time.
          </h1>
          <p>Professional laundry and cleaning services delivered to your doorstep.</p>
          <a href="#services" className="shop-button">
            Explore Services
          </a>
        </div>
      </section>

      <section className="shop-services" id="services">
        <h2>Our Laundry Services</h2>

        <div className="filters center">
          <input
            placeholder="Search services..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="name_asc">Name A-Z</option>
            <option value="price_low">Price: Low to High</option>
            <option value="price_high">Price: High to Low</option>
          </select>
        </div>

        {loading && <Loader text="Loading services..." />}
        {error && <ErrorMessage message={error} onRetry={load} />}

        <div className="service-grid">
          {items.map((service, index) => (
            <div className="service-card" key={service.id}>
              <div className={`service-image service-image-${index % 4}`}>{ICONS[index % 4]}</div>

              <div className="service-info">
                <h3>{service.name}</h3>
                <p>Professional care for your clothes.</p>
                <strong>{money(service.price)}</strong>

                {canOrder && (
                  <button
                    onClick={() => {
                      dispatch(addToCart(service));
                      toast.success(`${service.name} added to cart`);
                    }}
                  >
                    Add to Cart
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {!loading && !error && items.length === 0 && <p>No services found.</p>}
      </section>

      <footer className="shop-footer">
        <h3>Fresh Laundry</h3>
        <p>Clean clothes, convenient service.</p>
      </footer>
    </>
  );
}
