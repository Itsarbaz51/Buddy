import { connection } from "next/server";
import { Suspense } from "react";
import CustomerDetailsClient from "./CustomerDetailsClient";

async function DynamicMetadataMarker() {
  await connection();
  return null;
}

export default function CustomerDetailsPage() {
  return (
    <>
      <CustomerDetailsClient />
      <Suspense fallback={null}>
        <DynamicMetadataMarker />
      </Suspense>
    </>
  );
}
