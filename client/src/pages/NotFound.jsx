import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import Navbar from "../components/Navbar.jsx";

export default function NotFound() {
  return (
    <div className="page">
      <Navbar />
      <div className="empty-page">
        <h2>404 — Page not found</h2>
        <p>That page doesn't exist, but your next great feedback room does.</p>
        <Link className="btn btn-primary" to="/">
          <ArrowLeft size={16} /> Back home
        </Link>
      </div>
    </div>
  );
}
