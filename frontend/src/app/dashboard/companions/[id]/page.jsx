import { connection } from "next/server";
import { Suspense } from "react";
import CompanionDetailsClient from "./CompanionDetailsClient";

async function DynamicMetadataMarker() {
  await connection();
  return null;
}

export default function AdminCompanionDetailsPage() {
  return (
    <>
      <CompanionDetailsClient />
      <Suspense fallback={null}>
        <DynamicMetadataMarker />
      </Suspense>
    </>
  );
}
