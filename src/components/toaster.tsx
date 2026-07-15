"use client";

import { Toaster } from "sileo";

/** Root toast host — [Sileo](https://sileo.aaryan.design) with brand defaults. */
export function AppToaster() {
  return (
    <Toaster
      position="top-right"
      theme="light"
      offset={16}
      options={{
        duration: 4500,
        roundness: 10,
      }}
    />
  );
}
