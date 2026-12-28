"use client"; // Redux uses React context, so this must be a Client Component

import { useState, type ReactNode } from "react";
import { Provider } from "react-redux";
import { makeStore } from "./store";

export default function StoreProvider({ children }: { children: ReactNode }) {
  const [store] = useState(makeStore); // runs makeStore once, not on every render
  return <Provider store={store}>{children}</Provider>; // gives all children access
}
