import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import connectToDatabase from "@/lib/mongodb";
import User from "@/models/User";

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { goals, answers } = await request.json();

    await connectToDatabase();

    const userId = (session.user as any).id;
    
    // Update user in DB
    await User.findByIdAndUpdate(userId, {
      onboardingCompleted: true,
      trackingGoals: goals || [],
      onboardingExtras: answers || {}
    });

    return NextResponse.json({ message: "Onboarding completed successfully" }, { status: 200 });

  } catch (error) {
    console.error("Onboarding error:", error);
    return NextResponse.json({ message: "Something went wrong" }, { status: 500 });
  }
}
