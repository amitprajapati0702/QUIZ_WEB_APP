import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

// A minimal landing page that shows rotating quiz-related background images.
export default function Home({ isAuthenticated }) {
  const images = [
    "https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?q=80&w=1600&auto=format&fit=crop&ixlib=rb-4.0.3&s=1e8a1a6c1b7b3f0b6e1f1b2a8a5d6c3a",
    "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?q=80&w=1600&auto=format&fit=crop&ixlib=rb-4.0.3&s=5b9f3a4c6d6b2d4f8a1a6b8d2f3c4e5f",
    "https://images.unsplash.com/photo-1519389950473-47ba0277781c?q=80&w=1600&auto=format&fit=crop&ixlib=rb-4.0.3&s=6f7c8b9abd6c5e4f1a2b3c4d5e6f7a8b",
  ];

  const [index, setIndex] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setIndex((i) => (i + 1) % images.length), 4500);
    return () => clearInterval(t);
  }, [images.length]);

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background images */}
      {images.map((src, i) => (
        <div
          key={i}
          className={`absolute inset-0 bg-cover bg-center transition-opacity duration-1000 ${
            i === index ? "opacity-100 z-10" : "opacity-0 z-0"
          }`}
          style={{ backgroundImage: `url('${src}')` }}
          aria-hidden={i === index ? "false" : "true"}
        />
      ))}

      {/* overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/20 to-black/60" />

     
      </div>
   
  );
}
