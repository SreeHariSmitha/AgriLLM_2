// ChatNavbar.js

import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";

import ProfilePic from "../images/profile-picture.png";
import LogoutIcon from "../images/logout.png";

function ChatNavbar({ selectedModel, setSelectedModel }) {
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  const authToken = localStorage.getItem("authToken");
  const email = localStorage.getItem("email");

  const toggleDropdown = () => setDropdownOpen(!dropdownOpen);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("email");
    navigate("/login");
  };

  return (
    <div className="w-full bg-[#5d7442] text-white shadow-md px-8 py-4 flex justify-between items-center font-custom tracking-wide">
      {/* Branding */}
      <h1 className="text-2xl font-bold cursor-pointer">
        <Link to="/">AgriLLM</Link>
      </h1>

      {/* Right Side: Model selector + user menu */}
      <div className="flex items-center space-x-5">
        {/* Model Selector (always visible) */}
        <div className="flex items-center space-x-3">
          <label className="text-lg font-semibold">Model:</label>

          <select
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            className="p-2 bg-white text-black border border-gray-300 rounded-lg focus:outline-none"
          >
            <option value="bart">bart</option>
            <option value="gpt2">GPT-2</option>
            <option value="gemini">Gemini</option>
            <option value="llama3">Llama 3</option>
          </select>
        </div>

        {/* Profile Menu */}
        {authToken && (
          <div ref={dropdownRef} className="relative">
            {/* Avatar */}
            <img
              src={ProfilePic}
              alt="Profile"
              className="w-10 h-10 rounded-full cursor-pointer shadow-lg border-2 border-white"
              onClick={toggleDropdown}
            />

            {/* Dropdown */}
            {dropdownOpen && (
              <div className="absolute right-0 mt-3 w-56 bg-white text-black rounded-xl shadow-xl p-4 border z-50">
                {/* Email only */}
                <div className="flex items-center space-x-3">
                  <img
                    src={ProfilePic}
                    alt="User Avatar"
                    className="w-10 h-10 rounded-full"
                  />
                  <div>
                    <p className="font-semibold text-gray-800">{email}</p>
                  </div>
                </div>

                {/* Divider */}
                <div className="border-t my-3"></div>

                {/* Logout */}
                <div
                  onClick={handleLogout}
                  className="flex items-center space-x-3 cursor-pointer hover:bg-gray-200 p-2 rounded-lg transition"
                >
                  <img src={LogoutIcon} alt="Logout" className="w-6 h-6" />
                  <span className="font-medium text-gray-700">Logout</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default ChatNavbar;
