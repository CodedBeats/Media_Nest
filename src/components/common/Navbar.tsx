// dependencies
import { Link, useNavigate } from "react-router-dom";
// context
import { useAuth } from "../../hooks/useFirebaseAuth";


const pillClasses = `rounded-full bg-nest-bg/85 px-5 py-2.5 text-[15px] font-semibold text-nest-text backdrop-blur-sm
    transition-colors hover:bg-nest-chip cursor-pointer`;

const Navbar = () => {
    // context
    const { user, logout } = useAuth();

    // navigate
    const navigate = useNavigate();
    const handleLogout = () => {
        logout();
        navigate("/");
    };

    return (
        <header className="absolute inset-x-0 top-0 z-40">
            <nav className="mx-auto flex max-w-[90rem] items-center justify-between px-5 py-5 sm:px-10 sm:py-6 lg:px-14">
                <Link to="/" aria-label="Media Nest home" className="shrink-0">
                    <img src="/logo/logo-horizontal.svg" alt="Media Nest" className="h-7 sm:h-9 w-auto" />
                </Link>
                {user ? (
                    <button onClick={handleLogout} className={pillClasses}>
                        Logout
                    </button>
                ) : (
                    <Link to="/login" className={pillClasses}>
                        Admin login
                    </Link>
                )}
            </nav>
        </header>
    );
};

export default Navbar;
