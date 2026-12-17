import { connection } from "next/server";
import { Suspense } from "react";
import BuddyProfileClient from "./BuddyProfileClient";

async function DynamicMetadataMarker() {
  await connection();
  return null;
}

export default function BuddyProfilePage() {
  return (
    <>
      <BuddyProfileClient />
      <Suspense fallback={null}>
        <DynamicMetadataMarker />
      </Suspense>
    </>
  );
}
