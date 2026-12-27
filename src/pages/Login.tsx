// dependencies
import { useState, type FormEvent } from "react";
import { useNavigate } from 'react-router-dom';
// context
import { useAuth } from "../hooks/useFirebaseAuth";
// components
import NestHero from "../components/common/NestHero";
import { Field, TextInput } from "../components/ui/Form";
import { buttonClasses } from "../components/ui/styles";

const Login = () => {
    // navigate
    const navigate = useNavigate();
    // context
    const { loading, login } = useAuth();
    // state
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);


    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        try {
            setError(null);

            await login(email, password);
            // redirect
            navigate("/");

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } catch (err: any) {
            setError(err.message);
        }
    };


    return (
        <div className="min-h-svh bg-nest-bg pb-24">
            <NestHero title="Back to the nest" size="sm" />

            <main className="mx-auto max-w-[90rem] px-5 pt-10 sm:px-10 lg:px-14">
                <form
                    onSubmit={handleSubmit}
                    className="flex w-full max-w-md flex-col gap-6 rounded-3xl bg-nest-panel p-6 sm:p-8"
                >
                    <p className="text-[15px] text-nest-muted">Admin login</p>
                    <Field label="Email">
                        <TextInput
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                    </Field>
                    <Field label="Password">
                        <TextInput
                            type="password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                    </Field>
                    {error && <p className="text-[15px] text-nest-danger">{error}</p>}
                    <button
                        type="submit"
                        disabled={loading}
                        className={buttonClasses("amber", "lg", "w-full")}
                    >
                        {loading ? "Loading..." : "Login"}
                    </button>
                </form>
            </main>
        </div>
    );
};

export default Login;
