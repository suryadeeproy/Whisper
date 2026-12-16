import { Link } from "react-router-dom";
import Logo from "./Logo.jsx";
import ThemeToggle from "./ThemeToggle.jsx";

export default function Navbar({ right = null }) {
  return (
    <header className="navbar">
      <Link to="/" className="navbar-brand">
        <Logo />
      </Link>
      <div className="navbar-right">
        {right}
        <ThemeToggle />
      </div>
    </header>
  );
}
