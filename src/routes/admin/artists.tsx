import { createFileRoute } from "@tanstack/react-router";
import { ArtistsSection } from "@/components/admin/sections/artists";

export const Route = createFileRoute("/admin/artists")({ component: ArtistsSection });
