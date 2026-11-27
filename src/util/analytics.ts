import ReactGA from "react-ga4";

const enabled = import.meta.env.PROD;

if (enabled) {
  ReactGA.initialize("G-DCXEXKQE2B");
}

export function logEvent(action: string, label?: string) {
  if (enabled) {
    ReactGA.event({ category: "Game", action, label });
  }
}
