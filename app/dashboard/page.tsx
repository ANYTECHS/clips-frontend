"use client";

import React, { Component, type ReactNode, Suspense } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import DashboardContent from "@/components/dashboard/DashboardContent";
import DashboardLayout from "@/components/shared/DashboardLayout";
import { DashboardPageSkeleton } from "@/components/shared/SkeletonPresets";
import apiClient from "@/lib/apiClient";

async function getDashboardData() {
  // Issue #1601: already parallel (Promise.all), not a waterfall — kept
  // as-is.
  const [videosRes, platformsRes] = await Promise.all([
    apiClient.get("/videos?page=1&limit=6"),
    apiClient.get("/platforms"),
  ]);

  console.log("[DashboardPage] /videos response:", videosRes.data);
  console.log("[DashboardPage] /platforms response:", platformsRes.data);

  const videos = videosRes.data.data || (Array.isArray(videosRes.data) ? videosRes.data : []);

  // Sum up clipsCount across all videos
  const totalClips = videos.reduce((acc: number, v: any) => {
    const count = v.clipsCount ?? (Array.isArray(v.clips) ? v.clips.length : 0);
    return acc + count;
  }, 0);

  return {
    stats: {
      earnings: "—",
      clips: totalClips.toString(),
      platforms: String(platformsRes.data.accountCount || 0),
    },
    projects: videos.map((video: any) => ({
      ...video,
      id: video.id,
      title: video.title || "Untitled Video",
      clipsCount: video.clipsCount ?? (Array.isArray(video.clips) ? video.clips.length : 0),
      status: video.status || "completed",
      thumbnail: video.thumbnail || video.thumbnailUrl || video.thumb || video.coverUrl || video.poster || null,
      videoUrl: video.videoUrl || video.url || video.cloudinaryUrl || video.sourceUrl || null,
      clips: video.clips || [],
    })),
    totalVideos: videosRes.data.total || videos.length,
  };
}

const FALLBACK_DASHBOARD_DATA = {
  stats: { earnings: "—", clips: "0", platforms: "0" },
  projects: [] as any[],
};

/**
 * Issue #1601: useSuspenseQuery throws the fetch error to the nearest
 * Error Boundary instead of just leaving `data` undefined the way the
 * previous useQuery + isLoading check did. This boundary preserves that
 * same soft-fail behavior (fall back to empty-state stats/projects, no
 * crash) rather than only gaining Suspense's loading behavior and losing
 * the page's resilience to a failed fetch.
 */
export class DashboardErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: unknown) {
    console.error("[DashboardPage] data fetch failed:", error);
  }
  render() {
    if (this.state.hasError) {
      return (
        <DashboardContent
          stats={FALLBACK_DASHBOARD_DATA.stats}
          projects={FALLBACK_DASHBOARD_DATA.projects}
        />
      );
    }
    return this.props.children;
  }
}

function DashboardData() {
  const { data } = useSuspenseQuery({
    queryKey: ["dashboardData"],
    queryFn: getDashboardData,
    retry: false,
    // Refetch when user returns to the dashboard tab
    refetchOnWindowFocus: true,
    // Data is fresh for 10s (don't spam the API on quick navigations)
    staleTime: 10_000,
  });

  return (
    <DashboardContent
      stats={data?.stats || FALLBACK_DASHBOARD_DATA.stats}
      projects={data?.projects || FALLBACK_DASHBOARD_DATA.projects}
    />
  );
}

export default function DashboardPage() {
  return (
    <DashboardErrorBoundary>
      <Suspense
        fallback={
          <DashboardLayout>
            <DashboardPageSkeleton />
          </DashboardLayout>
        }
      >
        <DashboardData />
      </Suspense>
    </DashboardErrorBoundary>
  );
}
