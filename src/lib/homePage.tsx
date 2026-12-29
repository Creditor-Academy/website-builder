import { lazy, useState, type ComponentType } from "react";

let loadedHome: ComponentType | null = null;

/** Fetch the home page code. main.tsx calls this before mounting over the prerendered home page. */
export async function loadHomePage() {
  const module = await import("@/pages/Index");
  loadedHome = module.default;
  return module;
}

const LazyHome = lazy(loadHomePage);

/**
 * The "/" route. When the code is already here it renders at once, with no loading screen;
 * otherwise it behaves like the other lazy pages. The choice is fixed on mount so that the page
 * is not mounted a second time when the code arrives.
 */
export function HomePage() {
  const [Home] = useState<ComponentType>(() => loadedHome ?? LazyHome);
  return <Home />;
}
