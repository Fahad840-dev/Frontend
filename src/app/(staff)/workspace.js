export { Workspace as default } from "@/components/web/Workspace";
import React from "react";

export function ErrorBoundary({retry}){
  return <section className="ev-container ev-stack" role="alert">
    <h1>Couldn’t open the workspace</h1>
    <button className="ev-btn primary" onClick={retry}>Try again</button>
    <a href="/mechanic-requests">Open service requests</a>
    <a href="/pricing">Check availability</a>
  </section>;
}
