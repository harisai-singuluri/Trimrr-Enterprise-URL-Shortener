import {createContext, useCallback, useContext, useEffect, useState} from "react";
import {getCurrentUser} from "./db/apiAuth";
import useFetch from "./hooks/use-fetch";

const UrlContext = createContext();

const UrlProvider = ({children}) => {
  const {data: user, loading, fn: runFetchUser} = useFetch(getCurrentUser);
  const [authReady, setAuthReady] = useState(false);

  const isAuthenticated = Boolean(user && user.role === "authenticated");

  const fetchUser = useCallback(async () => {
    try {
      return await runFetchUser();
    } finally {
      setAuthReady(true);
    }
  }, [runFetchUser]);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  return (
    <UrlContext.Provider
      value={{user, fetchUser, loading, authReady, isAuthenticated}}
    >
      {children}
    </UrlContext.Provider>
  );
};

export const UrlState = () => {
  return useContext(UrlContext);
};

export default UrlProvider;
