import { Redirect } from "expo-router";

export function SignInRedirect() {
  if (typeof window === "undefined") return <Redirect href="/"/>;
  const next = window.location.pathname + window.location.search;
  return <Redirect href={{pathname:"/",params:{next}}}/>;
}
