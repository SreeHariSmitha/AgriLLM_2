import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../cssStyles/Button.css";

const SignUpButton = () => {
  const navigate = useNavigate();

  return (
    <button
      className="custom-button font-custom"
      style={{
        "--primary-color": "#ffffff",
        "--secondary-color": "#141F0E",
        "--hover-color": "#ffffff",
        "--arrow-width": "10px",
        "--arrow-stroke": "2px",
      }}
      onClick={() => navigate("/signup")}
    >
      <span className="tracking-tight">SIGN UP</span>
      <span className="arrow-wrapper">
        <span className="arrow"></span>
      </span>
    </button>
  );
};

function LandingNavbar() {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState(null);
  const authToken = localStorage.getItem("authToken");

  // ----------------------------
  // Smooth Scroll with Redirect
  // ----------------------------
  const scrollToLandingSection = (sectionId) => {
    if (window.location.pathname !== "/") {
      // Navigate to landing page first
      navigate("/");

      // Delay to allow LandingPage to mount
      setTimeout(() => {
        const section = document.getElementById(sectionId);
        if (section) section.scrollIntoView({ behavior: "smooth" });
      }, 300);
    } else {
      // Already on landing → scroll directly
      const section = document.getElementById(sectionId);
      if (section) section.scrollIntoView({ behavior: "smooth" });
    }
  };

  // ----------------------------
  // Logout
  // ----------------------------
  const logout = () => {
    localStorage.removeItem("email");
    localStorage.removeItem("authToken");
    navigate("/");
    window.location.reload();
  };

  // ----------------------------
  // Detect Active Section (Landing Only)
  // ----------------------------
  useEffect(() => {
    if (window.location.pathname !== "/") return;

    const sections = document.querySelectorAll("[id^='section']");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        });
      },
      { threshold: 0.5 }
    );

    sections.forEach((section) => observer.observe(section));
    return () => sections.forEach((section) => observer.unobserve(section));
  }, [window.location.pathname]);

  return (
    <nav className="bg-transparent">
      <div className="px-6 lg:px-16 py-8 flex flex-row justify-between items-center">
        {/* LOGO */}
        <div className="text-xl md:text-2xl font-bold text-white font-custom tracking-wide">
          <Link to="/">AgriLLM</Link>
        </div>

        {/* MENU ITEMS */}
        <div className="flex flex-row justify-between items-center space-x-4 md:space-x-16">
          {/* WHO WE ARE */}
          <button
            className={`text-sm font-custom md:text-base tracking-tight text-white ${
              activeSection === "section1" ? "font-bold" : "hover:mb-2"
            }`}
            onClick={() => scrollToLandingSection("section1")}
          >
            WHO WE ARE
          </button>

          {/* WHAT WE DO */}
          <button
            className={`text-sm font-custom md:text-base tracking-tight text-white ${
              activeSection === "section2" ? "font-bold" : "hover:mb-2"
            }`}
            onClick={() => scrollToLandingSection("section2")}
          >
            WHAT WE DO
          </button>

          {/* USERS */}
          <button
            className={`text-sm font-custom md:text-base tracking-tight text-white ${
              activeSection === "section3" ? "font-bold" : "hover:mb-2"
            }`}
            onClick={() => scrollToLandingSection("section3")}
          >
            USERS
          </button>

          {/* AUTH SECTION */}
          {!authToken ? (
            <>
              {/* LOGIN */}
              <Link
                to="/login"
                className="text-sm font-custom md:text-base tracking-tight text-white hover:mb-2"
              >
                LOGIN
              </Link>

              {/* SIGNUP BUTTON */}
              <SignUpButton />
            </>
          ) : (
            <>
              {/* LOGOUT */}
              <button
                onClick={logout}
                className="text-sm md:text-base font-custom tracking-tight text-white hover:underline"
              >
                LOGOUT
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

export default LandingNavbar;
