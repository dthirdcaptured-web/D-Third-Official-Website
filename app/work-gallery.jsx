"use client";

import Image from "next/image";
import { useCallback, useEffect, useId, useRef, useState } from "react";

export default function WorkGallery({ item }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activePhoto, setActivePhoto] = useState(0);
  const [featureState, setFeatureState] = useState("loading");
  const [featureRetry, setFeatureRetry] = useState(0);
  const dialogTitleId = useId();
  const dialogRef = useRef(null);

  const galleryPhotos = Array.isArray(item.gallery) ? item.gallery : [];
  const photos = [{ image: item.image, alt: item.alt || item.title }, ...galleryPhotos];
  const totalPhotos = photos.length;
  const selectedPhoto = photos[activePhoto] || photos[0];

  const nextPhoto = useCallback(() => {
    setActivePhoto((prev) => (prev + 1) % totalPhotos);
    setFeatureState("loading");
  }, [totalPhotos]);

  const prevPhoto = useCallback(() => {
    setActivePhoto((prev) => (prev - 1 + totalPhotos) % totalPhotos);
    setFeatureState("loading");
  }, [totalPhotos]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
      document.body.style.overflow = "hidden";
    }
    if (!isOpen && dialog.open) {
      dialog.close();
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        nextPhoto();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        prevPhoto();
      } else if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, nextPhoto, prevPhoto]);

  useEffect(() => {
    if (!isOpen) return;
    const image = dialogRef.current?.querySelector(".wedding-gallery-feature img");
    if (image?.complete) {
      setFeatureState(image.naturalWidth > 0 ? "loaded" : "error");
    }
  }, [activePhoto, featureRetry, isOpen]);

  function selectPhoto(index) {
    setActivePhoto(index);
    setFeatureState("loading");
    setFeatureRetry(0);
  }

  return (
    <>
      <div className="work-image-frame">
        <button
          className="work-photo-trigger"
          type="button"
          onClick={() => {
            setActivePhoto(0);
            setFeatureState("loading");
            setIsOpen(true);
          }}
          aria-haspopup="dialog"
          aria-label={`Open photography collection for ${item.title}`}
        >
          <Image
            src={item.image}
            alt={item.alt || item.title}
            fill
            sizes="(max-width: 760px) 100vw, (max-width: 1200px) 50vw, 40vw"
            className="gallery-cover-image"
          />
          <div className="work-photo-overlay">
            <span className="gallery-action-line">
              <span>View Photographic Collection ({totalPhotos} Plates)</span>
              <span className="action-arrow" aria-hidden="true">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </span>
            </span>
          </div>
        </button>
      </div>

      <dialog
        className="wedding-gallery-dialog"
        ref={dialogRef}
        aria-labelledby={dialogTitleId}
        onClose={() => setIsOpen(false)}
        onClick={(event) => {
          if (event.target === dialogRef.current) setIsOpen(false);
        }}
      >
        {isOpen && <div className="wedding-gallery-inner">
          <header className="wedding-gallery-topline">
            <div className="gallery-header-meta">
              <span className="gallery-kicker">Photographic Plate Archive</span>
              <h2 id={dialogTitleId}>{item.title}</h2>
              <span className="gallery-counter">
                Plate {String(activePhoto + 1).padStart(2, "0")} / {String(totalPhotos).padStart(2, "0")}
              </span>
            </div>
            <button
              className="wedding-gallery-close"
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close gallery viewer"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </header>

          <div className="wedding-gallery-stage">
            <figure className="wedding-gallery-feature">
              {featureState === "loading" && (
                <div className="gallery-feature-state gallery-loading-state" role="status">
                  <div className="gallery-spinner" aria-hidden="true" />
                  <span>Loading plate...</span>
                </div>
              )}

              <Image
                key={`${selectedPhoto.image}-${featureRetry}`}
                src={selectedPhoto.image}
                alt={selectedPhoto.alt || `${item.title} photograph ${activePhoto + 1}`}
                fill
                loading="eager"
                sizes="(max-width: 760px) 96vw, 85vw"
                onLoad={() => setFeatureState("loaded")}
                onError={() => setFeatureState("error")}
                className="feature-active-image"
              />

              {/* Navigation overlays */}
              {totalPhotos > 1 && (
                <>
                  <button
                    className="gallery-nav-btn gallery-nav-prev"
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      prevPhoto();
                    }}
                    aria-label="Previous plate"
                  >
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polyline points="15 18 9 12 15 6" />
                    </svg>
                  </button>
                  <button
                    className="gallery-nav-btn gallery-nav-next"
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      nextPhoto();
                    }}
                    aria-label="Next plate"
                  >
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                  </button>
                </>
              )}

              {featureState === "error" && (
                <div className="gallery-feature-state gallery-error-state" role="alert">
                  <span>Photograph plate could not be loaded.</span>
                  <button
                    type="button"
                    onClick={() => {
                      setFeatureState("loading");
                      setFeatureRetry((attempt) => attempt + 1);
                    }}
                    className="gallery-retry-btn"
                  >
                    Reload Plate
                  </button>
                </div>
              )}
            </figure>

            {/* Captions below image */}
            {selectedPhoto.alt && (
              <figcaption className="gallery-plate-caption">
                <span className="caption-number">[{String(activePhoto + 1).padStart(2, "0")}]</span>
                <span className="caption-text">{selectedPhoto.alt}</span>
              </figcaption>
            )}

            {totalPhotos > 1 && (
              <nav className="wedding-gallery-thumbnails" aria-label={`${item.title} thumbnails`}>
                {photos.map((photo, index) => (
                  <button
                    className={`thumb-btn ${index === activePhoto ? "is-active" : ""}`}
                    type="button"
                    onClick={() => selectPhoto(index)}
                    aria-label={`View plate ${index + 1}`}
                    aria-pressed={index === activePhoto}
                    key={`${photo.image}-${index}`}
                  >
                    <Image
                      src={photo.image}
                      alt=""
                      fill
                      sizes="90px"
                    />
                    <span className="thumb-number">{String(index + 1).padStart(2, "0")}</span>
                  </button>
                ))}
              </nav>
            )}
          </div>
        </div>}
      </dialog>
    </>
  );
}
