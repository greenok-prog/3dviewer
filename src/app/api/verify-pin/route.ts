import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const body = await request.json()
  const inputPin = body.pin
  const correctPin = process.env.PIN_CODE

  console.log(correctPin, inputPin);
  

  if (inputPin === correctPin) {
    return NextResponse.json({ success: true })
  }

  return NextResponse.json({ success: false }, { status: 401 })
}
