"use client"

import { FormEvent, useState } from "react"

export default function PinPrompt({ onSuccess }: { onSuccess: () => void }) {
  const [pin, setPin] = useState("")
  const [error, setError] = useState("")

  const handleSubmit = async (e:FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const res = await fetch("/api/verify-pin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin }),
    })

    if (res.ok) {
      localStorage.setItem("pinVerified", "true")
      onSuccess()
    } else {
      setError("Неверный PIN-код")
    }
  }

  return (
    <form onSubmit={(e) => handleSubmit(e)} className="flex flex-col items-center justify-center h-screen bg-gray-900 text-white">
      <h2 className="text-xl mb-4">Введите PIN-код для доступа</h2>
      <input
        type="password"
        value={pin}
        onChange={(e) => setPin(e.target.value)}
        className="p-2 rounded text-black bg-white"
      />
      <button type="submit" className="mt-4 bg-blue-500 px-4 py-2 rounded">
        Войти
      </button>
      {error && <p className="mt-2 text-red-500">{error}</p>}
    </form>
  )
}
