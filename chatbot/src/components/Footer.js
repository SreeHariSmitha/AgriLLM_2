import React from "react";

function Footer() {
  return (
    <footer className="bg-transparent shadow-md pt-3 pb-9 flex justify-center mt-auto">
      <div className="text-white tracking-widest text-xs text-center">
        &copy; {new Date().getFullYear()} AgriLLM. ALL RIGHTS RESERVED.
      </div>
    </footer>
  );
}

export default Footer;
