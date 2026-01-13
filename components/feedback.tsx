"use client"

import { useState, useRef, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { MessageSquare, Camera, X, RotateCcw } from 'lucide-react'

interface FeedbackBubble {
  x: number
  y: number
  text: string
}

export function Feedback() {
  const [isActive, setIsActive] = useState(false)
  const [bubbles, setBubbles] = useState<FeedbackBubble[]>([])
  const [currentText, setCurrentText] = useState("")
  const [userName, setUserName] = useState("")
  const containerRef = useRef<HTMLDivElement>(null)

  const handleActivate = () => setIsActive(true)
  const handleDeactivate = () => {
    setIsActive(false)
    setBubbles([])
    setCurrentText("")
  }

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (containerRef.current && isActive && currentText) {
        const rect = containerRef.current.getBoundingClientRect()
        const x = e.clientX - rect.left
        const y = e.clientY - rect.top
        setBubbles((prev) => [...prev, { x, y, text: currentText }])
        setCurrentText("")
      }
    },
    [currentText, isActive],
  )

  const captureScreenshot = useCallback(async () => {
    if (containerRef.current) {
      try {
        const html2canvas = (await import("html2canvas")).default
        
        html2canvas(document.body).then((canvas) => {
          // Add metadata to the canvas
          const ctx = canvas.getContext("2d")
          if (ctx) {
            ctx.font = "14px Arial"
            ctx.fillStyle = "white"
            ctx.fillRect(0, 0, canvas.width, 150)
            ctx.fillStyle = "black"
            ctx.fillText(`Name: ${userName}`, 10, 20)
            ctx.fillText(`Date: ${new Date().toLocaleString()}`, 10, 40)
            ctx.fillText(`App Version: 1.0.0`, 10, 60)
            ctx.fillText(`Current View: Feedback`, 10, 80)
          }

          // Convert to blob and download
          canvas.toBlob((blob) => {
            if (blob) {
              const url = URL.createObjectURL(blob)
              const link = document.createElement("a")
              link.href = url
              link.download = "feedback_screenshot.png"
              link.click()
            }
          })
        })
      } catch (error) {
        console.error("Failed to capture screenshot:", error)
      }
    }
  }, [userName])

  return (
    <>
      <Button variant="ghost" size="icon" onClick={handleActivate} className="relative">
        <MessageSquare className="h-5 w-5" />
      </Button>
      {isActive && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50">
          <div className="bg-white p-4 shadow-lg fixed top-0 left-0 right-0">
            <div className="flex items-center space-x-2">
              <Input
                value={currentText}
                onChange={(e) => setCurrentText(e.target.value)}
                placeholder="Geben Sie Ihr Feedback ein"
                className="flex-grow"
              />
              <Input value={userName} onChange={(e) => setUserName(e.target.value)} placeholder="Ihr Name" />
              <Button onClick={captureScreenshot}>
                <Camera className="w-4 h-4 mr-2" />
                Screenshot
              </Button>
              <Button onClick={() => setBubbles([])}>
                <RotateCcw className="w-4 h-4 mr-2" />
                Zurücksetzen
              </Button>
              <Button onClick={handleDeactivate}>
                <X className="w-4 h-4 mr-2" />
                Schließen
              </Button>
            </div>
          </div>
          <div ref={containerRef} onClick={handleClick} className="fixed inset-0 top-16 cursor-default overflow-hidden">
            {bubbles.map((bubble, index) => (
              <div
                key={index}
                className="absolute bg-white p-2 rounded shadow-lg"
                style={{ left: bubble.x, top: bubble.y }}
              >
                {bubble.text}
                <div
                  className="absolute w-0 h-0 border-l-8 border-r-8 border-t-8 border-l-transparent border-r-transparent border-t-white"
                  style={{
                    left: "50%",
                    bottom: "-8px",
                    transform: "translateX(-50%)",
                  }}
                ></div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  )
}
