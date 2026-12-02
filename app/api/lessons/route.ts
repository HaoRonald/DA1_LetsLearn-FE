import { NextResponse } from "next/server";

const unavailable = () => NextResponse.json(
  { message: "Standalone lessons are not available. Use course topics instead." },
  { status: 501 },
);

export async function GET() {
  return unavailable();
}

export async function POST() {
  return unavailable();
}
