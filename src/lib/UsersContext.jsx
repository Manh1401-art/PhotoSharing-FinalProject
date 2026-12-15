import { createContext, useContext, useState } from "react";
import useModel from "./useModel";
const UsersContext = createContext(null);
export function UsersProvider({ children }) {
  const users = useModel("/user/list");
  const [version, setVersion] = useState(0);
  const stats = useModel("/user/stats", version);
  return (
    <UsersContext.Provider
      value={{ ...users, stats, refresh: () => setVersion((v) => v + 1) }}
    >
      {children}
    </UsersContext.Provider>
  );
}
export function useUsers() {
  return useContext(UsersContext);
}
