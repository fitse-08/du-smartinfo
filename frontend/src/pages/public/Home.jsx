import { useEffect, useState } from "react";
import { Alert, Badge, Button, Spinner } from "react-bootstrap";
import { useOutletContext } from "react-router-dom";
import { listPublicDocuments } from "../../api/ragApi.js";

const SLIDES = [
  {
    id: 0,
    className: "slide-1",
    kicker: "Dilla University",
    title: "Official Campus Information, Published & Current",
    description:
      "Browse published News, Events, and Announcements—organized by department and visible within their active availability dates.",
  },
  {
    id: 1,
    className: "slide-2",
    kicker: "SmartInfo Assistant",
    title: "Short, Grounded Answers With Source Citations",
    description:
      "Ask questions in plain language. DU-SmartInfo gives concise answers cited from published university updates.",
  },
  {
    id: 2,
    className: "slide-3",
    kicker: "Always Up To Date",
    title: "Reliable Information for Students and Visitors",
    description:
      "Every published update displays its responsible department, category, and availability dates so you know what applies right now.",
  },
];

const CATEGORIES = [
  {
    key: "News",
    label: "News",
    description: "Reports about university developments or achievements.",
  },
  {
    key: "Events",
    label: "Events",
    description: "Activities with dates, times, and locations when known.",
  },
  {
    key: "Announcements",
    label: "Announcements",
    description: "Official notices, deadlines, instructions, or service changes.",
  },
];

function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString();
}

function formatAvailability(startDate, endDate) {
  if (!startDate && !endDate) return "Availability dates: ongoing";
  if (startDate && !endDate) return `Available from ${formatDate(startDate)}`;
  if (!startDate && endDate) return `Available until ${formatDate(endDate)}`;
  return `Availability dates: ${formatDate(startDate)} – ${formatDate(endDate)}`;
}

export default function Home() {
  const { openChat } = useOutletContext() || {};
  const [slideIndex, setSlideIndex] = useState(0);
  const [activeCategory, setActiveCategory] = useState("All");
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [backendError, setBackendError] = useState("");

  useEffect(() => {
    let active = true;
    listPublicDocuments()
      .then((data) => {
        if (active) setDocs(data);
      })
      .catch((err) => {
        if (active) {
          setBackendError(err?.message || "Unable to reach the backend server.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIndex((idx) => (idx + 1) % SLIDES.length);
    }, 6500);
    return () => clearInterval(timer);
  }, []);

  const prevSlide = () =>
    setSlideIndex((idx) => (idx - 1 + SLIDES.length) % SLIDES.length);
  const nextSlide = () => setSlideIndex((idx) => (idx + 1) % SLIDES.length);

  const onCarouselKeyDown = (e) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      prevSlide();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      nextSlide();
    }
  };

  const currentSlide = SLIDES[slideIndex];
  const visibleCategories =
    activeCategory === "All"
      ? CATEGORIES
      : CATEGORIES.filter((c) => c.key === activeCategory);

  const docsByCategory = (key) =>
    docs.filter((d) => (d.category || "Announcements").toLowerCase() === key.toLowerCase());

  return (
    <>
      <section
        className="du-hero-carousel mb-4"
        aria-roledescription="carousel"
        aria-label="Dilla University highlights"
        tabIndex={0}
        onKeyDown={onCarouselKeyDown}
      >
        <div
          className={`du-hero-slide ${currentSlide.className}`}
          aria-live="polite"
        >
          <span className="du-hero-kicker">{currentSlide.kicker}</span>
          <h1>{currentSlide.title}</h1>
          <p>{currentSlide.description}</p>
          <div className="d-flex flex-wrap gap-2 mt-2">
            {openChat && (
              <Button variant="light" className="fw-semibold text-success" onClick={openChat}>
                Ask SmartInfo
              </Button>
            )}
            <a href="#published-updates" className="btn btn-outline-light">
              View published updates
            </a>
          </div>
        </div>

        <button
          type="button"
          className="du-carousel-btn prev"
          onClick={prevSlide}
          aria-label="Previous slide"
        >
          &#8249;
        </button>
        <button
          type="button"
          className="du-carousel-btn next"
          onClick={nextSlide}
          aria-label="Next slide"
        >
          &#8250;
        </button>

        <div className="du-carousel-dots" role="tablist" aria-label="Slide indicators">
          {SLIDES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={idx === slideIndex}
              aria-label={`Show slide ${idx + 1}: ${s.kicker}`}
              className={`du-carousel-dot${idx === slideIndex ? " active" : ""}`}
              onClick={() => setSlideIndex(idx)}
            />
          ))}
        </div>
      </section>

      <section id="published-updates" aria-label="Published updates">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <div>
            <h2 className="h4 mb-0">Published updates</h2>
          </div>
          <div className="d-flex flex-wrap gap-2" role="tablist" aria-label="Filter updates by category">
            {["All", ...CATEGORIES.map((c) => c.key)].map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={activeCategory === cat}
                className={`du-category-pill${activeCategory === cat ? " active" : ""}`}
                onClick={() => setActiveCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <Spinner animation="border" role="status">
            <span className="visually-hidden">Loading</span>
          </Spinner>
        ) : backendError ? (
          <Alert variant="warning" className="small">
            Unable to load published updates right now: {backendError}
          </Alert>
        ) : docs.length === 0 ? (
          <Alert variant="light" className="border small text-muted">
            No published updates are currently within their availability dates.
          </Alert>
        ) : (
          <div className="d-flex flex-column gap-4">
            {visibleCategories.map((cat) => {
              const items = docsByCategory(cat.key);
              if (activeCategory === "All" && items.length === 0) return null;
              return (
                <div key={cat.key}>
                  <div className="mb-2">
                    <h3 className="h5 mb-0">{cat.label}</h3>
                    <p className="small text-muted mb-0">{cat.description}</p>
                  </div>
                  {items.length === 0 ? (
                    <Alert variant="light" className="border small text-muted mb-0">
                      No published {cat.label.toLowerCase()} are currently available.
                    </Alert>
                  ) : (
                    <div className="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-3">
                      {items.map((d) => (
                        <div className="col" key={d.id}>
                          <article className="du-doc-card h-100 p-3 d-flex flex-column gap-2">
                            <div className="d-flex flex-wrap align-items-center justify-content-between gap-1">
                              <Badge bg="success">{d.unit}</Badge>
                              <Badge bg="light" text="dark" className="border">
                                {d.category || "Announcements"}
                              </Badge>
                            </div>
                            <h4 className="h6 mb-0">{d.title}</h4>
                            <div className="small text-muted mt-auto pt-2">
                              <div>{formatAvailability(d.start_date, d.end_date)}</div>
                              <div>Published {formatDate(d.created_at)}</div>
                            </div>
                          </article>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
