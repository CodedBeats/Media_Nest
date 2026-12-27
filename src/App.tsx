import { BrowserRouter as Router, Navigate, Route, Routes } from "react-router-dom";

// pages
import Home from "./pages/Home";
import AddToNest from "./pages/AddToNest";
import Login from "./pages/Login";
import ComingSoon from "./pages/ComingSoon";

// cpmponents
import Navbar from "./components/common/Navbar";
import ScrollToTop from "./components/common/ScrollToTop";


const App = () => {
    return (
        <Router>
            <ScrollToTop />
            <div className="relative">
                <Navbar />
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/add" element={<AddToNest />} />

                    {/* old per-type pages now live as tabs on the home page */}
                    <Route path="/series" element={<Navigate to="/?type=series" replace />} />
                    <Route path="/movies" element={<Navigate to="/?type=movie" replace />} />
                    <Route path="/manga" element={<Navigate to="/?type=manga" replace />} />

                    <Route path="/login" element={<Login />} />

                    <Route path="/coming-soon" element={<ComingSoon />} />
                </Routes>
            </div>
        </Router>
    );
};

export default App;
