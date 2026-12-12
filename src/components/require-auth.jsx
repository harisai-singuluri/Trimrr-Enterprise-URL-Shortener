import {Navigate} from "react-router-dom";
import {UrlState} from "@/context";
import {BarLoader} from "react-spinners";

function RequireAuth({children}) {
  const {loading, authReady, isAuthenticated} = UrlState();

  if (!authReady || loading) {
    return <BarLoader width={"100%"} color="#4F46E5" />;
  }

  useEffect(() => {
    if (!isAuthenticated && loading === false) navigate("/auth");
  }, [isAuthenticated, loading, navigate]);

  if (loading) return <BarLoader width={"100%"} color="#36d7b7" />;

  if (isAuthenticated) return children;
}

export default RequireAuth;
