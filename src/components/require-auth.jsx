import {Navigate} from "react-router-dom";
import {UrlState} from "@/context";
import {BarLoader} from "react-spinners";

function RequireAuth({children}) {
  const {loading, authReady, isAuthenticated} = UrlState();

  if (!authReady || loading) {
    return <BarLoader width={"100%"} color="#4F46E5" />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth" replace />;
  }

  return children;
}

export default RequireAuth;
