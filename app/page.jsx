"use client";
import React from "react";
import "./globals.css";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

export default function Page() {
  const [isMobile, setIsMobile] = React.useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  React.useEffect(() => {
    const elements = document.querySelectorAll(".lc-scroll-reveal");
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) entry.target.classList.add("visible");
      });
    });
    elements.forEach((el) => observer.observe(el));
  }, []);
  React.useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);
  React.useEffect(() => {
    const canvas = document.getElementById("heroCanvas");
    if (!canvas) return;

    // Basic scene + camera + renderer
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      40,
      (canvas.clientWidth || window.innerWidth) /
        (canvas.clientHeight || window.innerHeight),
      0.1,
      1000
    );
    camera.position.set(0, 1, 6);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
    });
    const heroSection = document.querySelector(".lc-hero-section");
    renderer.setSize(
      canvas.clientWidth || window.innerWidth,
      canvas.clientHeight || window.innerHeight
    );
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;

    // Post-processing composer + subtle bloom
    const composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);

    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(canvas.clientWidth, canvas.clientHeight),
      0.6, // strength (subtle)
      0.8, // radius
      0.85 // threshold
    );
    composer.addPass(bloomPass);

    // Soft cone behind the model to simulate light rays (cheap god-ray look)
    const coneGeom = new THREE.ConeGeometry(3.5, 8, 32, 1, true);
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0xffd27a,
      transparent: true,
      opacity: 0.06,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const cone = new THREE.Mesh(coneGeom, coneMat);
    cone.rotation.x = -Math.PI / 2;
    cone.position.set(0, 1, -2.2);
    cone.scale.set(4, 4, 4);
    scene.add(cone);

    // Particle field (3D points) behind and around the model
    const particlesCount = 800;
    const positions = new Float32Array(particlesCount * 3);
    for (let i = 0; i < particlesCount; i++) {
      positions[i * 3 + 0] = (Math.random() - 0.5) * 40; // x
      positions[i * 3 + 1] = (Math.random() - 0.5) * 20; // y
      positions[i * 3 + 2] = (Math.random() - 0.5) * 25; // z
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0xffd27a,
      size: 0.035,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    // Lights
    const light1 = new THREE.DirectionalLight(0xffffff, 1.2);
    light1.position.set(3, 5, 5);
    scene.add(light1);

    const light2 = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(light2);

    // Model reference holder for animation and mouse parallax
    let modelRef = null;
    let targetRotX = 0;
    let targetRotY = 0;

    const loader = new GLTFLoader();
    loader.load("/hero_3d.glb", (gltf) => {
      modelRef = gltf.scene;
      modelRef.scale.set(2.2, 2.2, 2.2);
      modelRef.position.set(2.8, -1, 0);
      modelRef.rotation.y = Math.PI;
      scene.add(modelRef);
    });

    // Mouse parallax for model and background elements
    const heroBg = document.querySelector(".lc-hero-bg");
    const heroLight = document.querySelector(".lc-hero-light");
    window.addEventListener("mousemove", (e) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 30;
      const y = (e.clientY / window.innerHeight - 0.5) * 30;

      if (heroBg)
        heroBg.style.transform = `translateX(-50%) translate(${x * 0.35}px, ${
          y * 0.35
        }px)`;
      if (heroLight)
        heroLight.style.transform = `translate(${x * 1.2}px, ${y * 1.2}px)`;

      // update targets for 3D model subtle tilt
      targetRotY = (e.clientX / window.innerWidth - 0.5) * 0.6;
      targetRotX = (e.clientY / window.innerHeight - 0.5) * 0.35;
    });

    // Animation loop
    function animate() {
      requestAnimationFrame(animate);

      // particle slow motion
      particles.rotation.y += 0.0008;

      // slow vertical drift for particles
      particles.position.y = Math.sin(Date.now() * 0.0005) * 0.06;

      // cone subtle pulse
      cone.material.opacity = 0.04 + 0.02 * Math.sin(Date.now() * 0.0012);

      // smooth model follow
      if (modelRef) {
        // constant auto‑rotation
        modelRef.rotation.y += 0.004;

        // subtle mouse tilt without overriding auto‑rotation
        modelRef.rotation.x += (targetRotX - modelRef.rotation.x) * 0.06;
        modelRef.rotation.z += (targetRotY - modelRef.rotation.z) * 0.06;

        modelRef.position.y = Math.sin(Date.now() * 0.001) * 0.05;
      }

      // render with composer for bloom
      composer.render();
    }
    animate();

    // handle resize
    window.addEventListener("resize", () => {
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      composer.setSize(w, h);
    });

    // cleanup function
    return () => {
      window.removeEventListener("resize", () => {});
      window.removeEventListener("mousemove", () => {});
      if (renderer) renderer.dispose();
    };
  }, []);
  React.useEffect(() => {
    const carousel = document.getElementById("lc-carousel");
    if (!carousel) return;

    const pause = () => carousel.classList.add("paused");
    const resume = () => carousel.classList.remove("paused");

    carousel.addEventListener("mouseenter", pause);
    carousel.addEventListener("mouseleave", resume);

    return () => {
      carousel.removeEventListener("mouseenter", pause);
      carousel.removeEventListener("mouseleave", resume);
    };
  }, []);
  return (
    <div className="lc-container">
      {/* HEADER */}
      <header className="lc-header">
        <div className={`lc-header-effects ${isMobile ? "hidden" : ""}`}>
          <div className="lc-golden-glow"></div>
          <div className="lc-smoke"></div>
          <div className="lc-film-grain"></div>
        </div>
        <div className="lc-header-left">
          <img src="/logo.png" alt="La Capella Logo" className="lc-logo" />
          <nav className="lc-nav">
            <a href="/" className="lc-nav-link">
              Home
            </a>
            <a href="/about" className="lc-nav-link">
              About
            </a>
            <a href="/portfolio" className="lc-nav-link">
              Portfolio
            </a>
            <a href="/services" className="lc-nav-link">
              Services
            </a>
            <a href="/contact" className="lc-nav-link">
              Contact
            </a>
          </nav>
        </div>

        <div className="lc-header-right">
          <a href="#" className="lc-social-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
              <path d="M22 12C22 6.48 17.52 2 12 2S2 6.48 2 12c0 5 3.66 9.13 8.44 9.88v-6.99H8.1v-2.89h2.34V9.41c0-2.3 1.37-3.57 3.47-3.57.99 0 2.03.18 2.03.18v2.24h-1.14c-1.12 0-1.47.7-1.47 1.42v1.7h2.5l-.4 2.89h-2.1v6.99C18.34 21.13 22 17 22 12z" />
            </svg>
          </a>
          <a href="#" className="lc-social-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
              <path d="M7 2C4.24 2 2 4.24 2 7v10c0 2.76 2.24 5 5 5h10c2.76 0 5-2.24 5-5V7c0-2.76-2.24-5-5-5H7zm10 2c1.65 0 3 1.35 3 3v10c0 1.65-1.35 3-3 3H7c-1.65 0-3-1.35-3-3V7c0-1.65 1.35-3 3-3h10zm-5 3.5A5.5 5.5 0 1 0 17.5 13 5.51 5.51 0 0 0 12 7.5zm0 9A3.5 3.5 0 1 1 15.5 13 3.5 3.5 0 0 1 12 16.5zM17.8 6a1.2 1.2 0 1 0 1.2 1.2A1.2 1.2 0 0 0 17.8 6z" />
            </svg>
          </a>
          <a href="#" className="lc-social-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
              <path d="M20.45 20.45h-3.55v-5.4c0-1.29-.02-2.95-1.8-2.95-1.8 0-2.07 1.4-2.07 2.85v5.5H9.48V9h3.4v1.56h.05c.47-.89 1.62-1.83 3.33-1.83 3.56 0 4.22 2.34 4.22 5.37v6.35zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.55V9h3.57v11.45zM22.23 0H1.77A1.76 1.76 0 0 0 0 1.75v20.5C0 23.44.79 24 1.77 24h20.46c.98 0 1.77-.56 1.77-1.75V1.75C24 .56 23.21 0 22.23 0z" />
            </svg>
          </a>
        </div>
        {/* Mobile Menu Button (render only when runtime width is mobile) */}
        {isMobile && (
          <div className="lc-header-right">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle mobile menu"
              className="text-white text-3xl relative z-50"
            >
              {mobileMenuOpen ? "✕" : "☰"}
            </button>
          </div>
        )}

        {/* Mobile Dropdown Menu */}
        {isMobile && mobileMenuOpen && (
          <div className="md:hidden fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex justify-center items-center px-6">
            <div className="flex flex-col w-full max-w-sm py-8 px-8 space-y-6 text-white bg-white/10 rounded-2xl backdrop-blur-2xl shadow-2xl text-center">
              <a
                href="/"
                className="hover:text-red-500"
                onClick={() => setMobileMenuOpen(false)}
              >
                Home
              </a>
              <a
                href="/about"
                className="hover:text-red-500"
                onClick={() => setMobileMenuOpen(false)}
              >
                About
              </a>
              <a
                href="/portfolio"
                className="hover:text-red-500"
                onClick={() => setMobileMenuOpen(false)}
              >
                Portfolio
              </a>
              <a
                href="/services"
                className="hover:text-red-500"
                onClick={() => setMobileMenuOpen(false)}
              >
                Services
              </a>
              <a
                href="/contact"
                className="hover:text-red-500"
                onClick={() => setMobileMenuOpen(false)}
              >
                Contact
              </a>
            </div>
          </div>
        )}
      </header>

      {/* MAIN CONTENT */}
      <main className="lc-main">
        <div className="lc-hero-section">
          <canvas
            id="heroCanvas"
            className="lc-hero-background-canvas"
          ></canvas>
          {/* LEFT CONTENT */}
          <div className="lc-hero-left">
            <h1 className="lc-hero-title">
              Every Frame. Every Emotion. Crafted With Purpose
            </h1>

            <p className="lc-hero-subheadline">
              Cinematic storytelling for films, web series, commercials, brands
              &amp; digital audiences.
            </p>

            <p className="lc-hero-description">
              La Capella Studios is a full-service production house delivering
              high-quality, story-driven content across film, TV &amp; digital
              platforms.
            </p>

            <div className="lc-hero-buttons">
              <button className="lc-btn-primary">
                <span className="icon">🚀</span>
                Start a Project
              </button>

              <button className="lc-btn-reel">
                <span className="icon">🎬</span>
                View Our Work
              </button>
            </div>
          </div>

          {/* RIGHT: HERO 3D MODEL — Three.js Canvas */}
          <div className="lc-hero-right"></div>
        </div>
      </main>

      {/* WHAT WE DO — FEATURE CARDS */}
      <section className="lc-what-we-do">
        <h2 className="lc-section-title">What We Do</h2>

        {/* ROTATING CAROUSEL */}
        <div className="lc-carousel-wrapper">
          <div id="lc-carousel" className="lc-carousel">
            {[
              {
                title: "Film Production",
                desc: "Feature films, OTT, mini-series",
              },
              { title: "Ad Films", desc: "TVCs, digital ads, brand campaigns" },
              {
                title: "Corporate Films",
                desc: "Company profiles, training, HR",
              },
              {
                title: "Explainer Videos",
                desc: "Animated, hybrid, live-action",
              },
              { title: "Post-Production", desc: "Editing, color, VFX, DI" },
              {
                title: "Photography & AI Content",
                desc: "Brand, product & event visuals",
              },
            ].map((item, index) => (
              <div
                key={index}
                className="lc-carousel-card"
                style={{ "--index": index, "--quantity": 6 }}
              >
                <div className="content">
                  <h3>{item.title}</h3>
                  <p>{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* WHY CHOOSE US — HIGHLIGHTS */}
      <section className="lc-why-choose-us">
        <h2 className="lc-section-title">Why Choose Us</h2>

        <div className="lc-why-grid">
          <div className="lc-why-card">50+ Creative Experts</div>
          <div className="lc-why-card">End-to-End In-House Production</div>
          <div className="lc-why-card">High Cinematic Quality</div>
          <div className="lc-why-card">Proven Portfolio Across India</div>
          <div className="lc-why-card">Trusted by Leading Brands</div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="lc-footer">
        <div className="lc-footer-left">
          <img
            src="/logo.png"
            alt="La Capella Studios"
            className="lc-footer-logo"
          />
          <p>
            © {new Date().getFullYear()} La Capella Studios • All Rights
            Reserved
          </p>
        </div>

        <div className="lc-footer-links">
          <a href="#portfolio">Portfolio</a>
          <a href="#services">Services</a>
          <a href="#contact">Contact</a>
        </div>

        <div className="lc-footer-contact">
          <p>contact@lacapellastudios.com</p>
          <p>+91 98765 43210</p>
        </div>
      </footer>

      <script
        dangerouslySetInnerHTML={{
          __html: `
            window.addEventListener('scroll', () => {
              if (window.scrollY > 30) {
                document.body.classList.add('scrolled');
              } else {
                document.body.classList.remove('scrolled');
              }
            });
          `,
        }}
      ></script>
    </div>
  );
}
