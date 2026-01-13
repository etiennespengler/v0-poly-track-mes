"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import Link from "next/link"
import { PlusCircle, Download, LinkIcon, Loader2, Settings } from 'lucide-react'
import { toast } from "@/components/ui/use-toast"
import { useMachines } from "@/hooks/use-machines"
import type { Database } from "@/lib/database.types"
import { useTools } from "@/hooks/use-tools"
import { createThingsBoardDeviceAndDashboard } from "@/app/actions/thingsboard-actions"
import { supabase } from "@/lib/supabase"
import { updateMachine, deleteMachine } from "@/app/actions/thingsboard-actions"

type MachineInsert = Database["public"]["Tables"]["machines"]["Insert"]
type MachineType = Database["public"]["Tables"]["machines"]["Row"] // Use the full Machine type from DB

interface Machine {
  id: string
  name: string
  location: string
  status: string
  firmware_version: string
  thingsboard_device_id?: string | null
  thingsboard_mqtt_url?: string | null
  thingsboard_dashboard_url?: string | null
  thingsboard_access_token?: string | null
}

const machineProfiles = ["Standard", "High Performance", "Energy Efficient", "Custom"]
const centeringOptions = ["Mechanisch", "Hydraulisch", "Elektrisch"]

// UPDATED: FirmwareConfig interface with more network settings
interface FirmwareConfig {
  connectivity: {
    type: "WiFi" | "Ethernet" | "5G"
    wifi?: {
      ssid: string
      password: string
      ip_config: "DHCP" | "Static"
      static_ip?: string
      static_gateway?: string
      static_subnet?: string
      static_dns1?: string
      static_dns2?: string
    }
    ethernet?: {
      ip_config: "DHCP" | "Static"
      static_ip?: string
      static_gateway?: string
      static_subnet?: string
      static_dns1?: string
      static_dns2?: string
    }
    cellular?: {
      apn: string
      sim_pin?: string // Optional, depending on user needs
    }
  }
  thingsboard: {
    mqtt_broker: string
    mqtt_port: number
    device_access_token: string
    telemetry_topic: string
    attributes_topic: string
  }
  intervals: {
    telemetry_interval_ms: number
    attribute_request_interval_ms: number
  }
  io_config: {
    profile: "Standard" | "Advanced"
    digital_outputs: {
      DO1: string
      DO2: string
      DO3: string
      DO4: string
      DO5: string
      DO6: string
    }
  }
  machine_id: string
}

export default function MachinesPage() {
  const { machines, loading, error, refetch, usingMockData } = useMachines()
  const { tools } = useTools()
  const [searchTerm, setSearchTerm] = useState("")
  const [newMachine, setNewMachine] = useState<MachineInsert>({
    name: "",
    manufacturer: "",
    type: "",
    year_built: new Date().getFullYear(),
    mounting_dimensions_x: 0,
    mounting_dimensions_y: 0,
    shot_weight: 0,
    output: 0,
    opening_stroke: 0,
    centering: "",
    fixed_tool_id: null,
    profile: "Standard",
    gateway_settings: "",
    config_settings: "",
    client_linked: false,
    location: "Production Floor",
  })
  const [isAddMachineDialogOpen, setIsAddMachineDialogOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // NEW: State for Firmware Generation Dialog
  const [isFirmwareDialogOpen, setIsFirmwareDialogOpen] = useState(false)
  const [selectedMachineForFirmware, setSelectedMachineForFirmware] = useState<MachineType | null>(null)
  const [firmwareConfig, setFirmwareConfig] = useState<FirmwareConfig>({
    connectivity: {
      type: "WiFi",
      wifi: {
        ssid: "",
        password: "",
        ip_config: "DHCP",
      },
    },
    thingsboard: {
      mqtt_broker: "",
      mqtt_port: 1883,
      device_access_token: "",
      telemetry_topic: "v1/devices/me/telemetry",
      attributes_topic: "v1/devices/me/attributes",
    },
    intervals: {
      telemetry_interval_ms: 5000,
      attribute_request_interval_ms: 60000,
    },
    io_config: {
      profile: "Standard",
      digital_outputs: {
        DO1: "Machine Cycle Running",
        DO2: "General Machine Alarm",
        DO3: "Mold Open/Closed Status",
        DO4: "Material Hopper Low",
        DO5: "Part Ejection Confirmed",
        DO6: "Safety Door Open",
      },
    },
    machine_id: "",
  })
  const [isSavingFirmware, setIsSavingFirmware] = useState(false) // Renamed from isGeneratingFirmware

  // NEW: State for Manual MQTT Input Dialog
  const [isManualMqttDialogOpen, setIsManualMqttDialogOpen] = useState(false)
  const [manualMqttUrl, setManualMqttUrl] = useState("")
  const [manualAccessToken, setManualAccessToken] = useState("")

  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isFirmwareConfigDialogOpen, setIsFirmwareConfigDialogOpen] = useState(false)
  const [isManualMqttInputOpen, setIsManualMqttInputOpen] = useState(false)

  const [newMachineState, setNewMachineState] = useState({
    name: '',
    location: '',
    status: 'Offline',
    firmware_version: '1.0.0',
  })
  const [editedMachine, setEditedMachine] = useState<Machine | null>(null)
  const [machineToDelete, setMachineToDelete] = useState<Machine | null>(null)
  const [firmwareConfigState, setFirmwareConfigState] = useState({
    mqttBrokerUrl: '',
    mqttPort: '',
    accessToken: '',
    deviceName: '',
    deviceType: '',
  })
  const [manualMqttInput, setManualMqttInput] = useState({
    mqttBrokerUrl: '',
    mqttPort: '',
    accessToken: '',
  })

  useEffect(() => {
    if (selectedMachineForFirmware) {
      // Extract host and port from thingsboard_mqtt_url
      let brokerUrl = '';
      let port = '';
      let accessToken = selectedMachineForFirmware.thingsboard_access_token || '';

      if (selectedMachineForFirmware.thingsboard_mqtt_url) {
        try {
          const url = new URL(selectedMachineForFirmware.thingsboard_mqtt_url);
          brokerUrl = url.hostname;
          port = url.port || '1883'; // Default MQTT port
          // Access token might also be in the URL query param, but we prefer the direct column
          const urlParams = new URLSearchParams(url.search);
          if (!accessToken && urlParams.has('token')) {
            accessToken = urlParams.get('token') || '';
          }
        } catch (e) {
          console.error("Invalid MQTT URL from DB:", selectedMachineForFirmware.thingsboard_mqtt_url, e);
          // Fallback to empty if URL is malformed
          brokerUrl = '';
          port = '';
        }
      }

      setFirmwareConfigState({
        mqttBrokerUrl: brokerUrl,
        mqttPort: port,
        accessToken: accessToken,
        deviceName: selectedMachineForFirmware.name,
        deviceType: 'machine', // Assuming a fixed type for machines
      });
    }
  }, [selectedMachineForFirmware]);

  const filteredMachines = machines.filter(
    (machine) =>
      machine.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      machine.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      machine.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
      machine.manufacturer.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const handleAddMachine = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    console.log("Attempting to add new machine:", newMachine)

    try {
      console.log("Step 1: Adding machine to Supabase...")
      const result = await addMachine(newMachine) // Add machine to Supabase first
      if (!result) {
        throw new Error("Failed to add machine to database.")
      }
      console.log("Step 1 Result: Machine added to Supabase:", result)

      console.log("Step 2: Creating ThingsBoard device and dashboard...")
      const { thingsboardDeviceId, thingsboardMqttUrl, thingsboardDashboardUrl } =
        await createThingsBoardDeviceAndDashboard(result.name, result.id)
      console.log("Step 2 Result: ThingsBoard device and dashboard created.", {
        thingsboardDeviceId,
        thingsboardMqttUrl,
        thingsboardDashboardUrl,
      })

      console.log("Step 3: Updating machine in Supabase with ThingsBoard details...")
      const supabaseClient = supabase()
      if (!supabaseClient) {
        throw new Error("Supabase client not configured")
      }

      const { error: updateError } = await supabaseClient
        .from("machines")
        .update({
          thingsboard_device_id: thingsboardDeviceId,
          thingsboard_mqtt_url: thingsboardMqttUrl,
          thingsboard_dashboard_url: thingsboardDashboardUrl,
        })
        .eq("id", result.id)

      if (updateError) {
        console.error("Step 3 Error: Supabase update failed:", updateError.message)
        throw new Error(updateError.message)
      }
      console.log("Step 3 Result: Machine updated in Supabase with ThingsBoard details.")

      setNewMachine({
        name: "",
        manufacturer: "",
        type: "",
        year_built: new Date().getFullYear(),
        mounting_dimensions_x: 0,
        mounting_dimensions_y: 0,
        shot_weight: 0,
        output: 0,
        opening_stroke: 0,
        centering: "",
        fixed_tool_id: null,
        profile: "Standard",
        gateway_settings: "",
        config_settings: "",
        client_linked: false,
        location: "Production Floor",
      })
      setIsAddMachineDialogOpen(false)
      toast({
        title: "Maschine hinzugefügt",
        description: `Neue Maschine ${result.id} wurde erfolgreich hinzugefügt und mit ThingsBoard synchronisiert.`,
      })
      console.log("Success: Toast notification displayed for successful machine creation.")
      refetch()
    } catch (error: any) {
      console.error("Error during machine creation process:", error)
      toast({
        title: "Fehler",
        description: `Maschine konnte nicht hinzugefügt oder mit ThingsBoard synchronisiert werden: ${error.message || "Unbekannter Fehler"}`,
        variant: "destructive",
      })
      console.log("Error: Toast notification displayed for failed machine creation.")
    } finally {
      setIsSubmitting(false)
      console.log("Submission process finished.")
    }
  }

  const handleImportSettings = async () => {
    await new Promise((resolve) => setTimeout(resolve, 1000))
    setNewMachine({
      ...newMachine,
      gateway_settings: "Imported Gateway Settings",
      config_settings: "Imported Configuration Settings",
    })
    toast({
      title: "Einstellungen importiert",
      description: "Gateway- und Konfigurationseinstellungen wurden erfolgreich importiert.",
    })
  }

  const handleGenerateClient = async () => {
    await new Promise((resolve) => setTimeout(resolve, 1000))
    setNewMachine({
      ...newMachine,
      client_linked: true,
    })
    toast({
      title: "Client generiert",
      description: "Maschinenclient wurde erfolgreich generiert und verknüpft.",
    })
  }

  // Helper function to get default firmware config
  const getDefaultFirmwareConfig = (machine: MachineType): FirmwareConfig => ({
    connectivity: {
      type: "WiFi",
      wifi: {
        ssid: "",
        password: "",
        ip_config: "DHCP",
      },
    },
    thingsboard: {
      mqtt_broker: "", // Initialize empty
      mqtt_port: 1883, // Default, but will be overwritten if URL exists
      device_access_token: "", // Initialize empty
      telemetry_topic: "v1/devices/me/telemetry",
      attributes_topic: "v1/devices/me/attributes",
    },
    intervals: {
      telemetry_interval_ms: 5000,
      attribute_request_interval_ms: 60000,
    },
    io_config: {
      profile: "Standard",
      digital_outputs: {
        DO1: "Machine Cycle Running",
        DO2: "General Machine Alarm",
        DO3: "Mold Open/Closed Status",
        DO4: "Material Hopper Low",
        DO5: "Part Ejection Confirmed",
        DO6: "Safety Door Open",
      },
    },
    machine_id: machine.id,
  })

  // NEW: Firmware Generation Logic
  const handleGenerateFirmwareClick = (machine: MachineType) => {
    setSelectedMachineForFirmware(machine)

    let initialFirmwareConfig: FirmwareConfig = getDefaultFirmwareConfig(machine)

    // Attempt to parse existing firmware from DB
    if (machine.firmware) {
      try {
        const parsedConfig = JSON.parse(machine.firmware as string) as FirmwareConfig
        // Deep merge to ensure all fields are present, even if omitted in stored JSON
        initialFirmwareConfig = {
          ...initialFirmwareConfig, // Start with full defaults
          ...parsedConfig, // Overlay parsed values
          connectivity: {
            ...initialFirmwareConfig.connectivity,
            ...parsedConfig.connectivity,
            wifi: parsedConfig.connectivity?.wifi
              ? { ...initialFirmwareConfig.connectivity.wifi, ...parsedConfig.connectivity.wifi }
              : initialFirmwareConfig.connectivity.wifi,
            ethernet: parsedConfig.connectivity?.ethernet
              ? { ...initialFirmwareConfig.connectivity.ethernet, ...parsedConfig.connectivity.ethernet }
              : initialFirmwareConfig.connectivity.ethernet,
            cellular: parsedConfig.connectivity?.cellular
              ? { ...initialFirmwareConfig.connectivity.cellular, ...parsedConfig.connectivity.cellular }
              : initialFirmwareConfig.connectivity.cellular,
          },
          thingsboard: {
            ...initialFirmwareConfig.thingsboard,
            ...parsedConfig.thingsboard,
          },
          intervals: {
            ...initialFirmwareConfig.intervals,
            ...parsedConfig.intervals,
          },
          io_config: {
            ...initialFirmwareConfig.io_config,
            ...parsedConfig.io_config,
            digital_outputs: {
              ...initialFirmwareConfig.io_config.digital_outputs,
              ...parsedConfig.io_config.digital_outputs,
            },
          },
        }
      } catch (e) {
        console.error("Error parsing existing firmware JSON, falling back to defaults:", e)
        toast({
          title: "Fehler beim Laden der Firmware",
          description: "Die gespeicherte Firmware-Konfiguration ist ungültig. Bitte neu generieren.",
          variant: "destructive",
        })
        // initialFirmwareConfig already holds defaults, no need to re-assign
      }
    }

    // Prioritize DB values for ThingsBoard connection details
    let hasThingsBoardInfo = true
    if (machine.thingsboard_mqtt_url) {
      try {
        const url = new URL(machine.thingsboard_mqtt_url)
        initialFirmwareConfig.thingsboard.mqtt_broker = `${url.protocol}//${url.hostname}`
        initialFirmwareConfig.thingsboard.mqtt_port = url.port
          ? Number.parseInt(url.port)
          : url.protocol === "mqtts:"
            ? 8883
            : 1883
      } catch (e) {
        console.warn("Invalid ThingsBoard MQTT URL in DB, unable to pre-fill broker/port:", e)
        hasThingsBoardInfo = false
      }
    } else {
      hasThingsBoardInfo = false
    }

    if (machine.thingsboard_access_token) {
      initialFirmwareConfig.thingsboard.device_access_token = machine.thingsboard_access_token
    } else {
      hasThingsBoardInfo = false
    }

    // If essential ThingsBoard info is missing, open manual dialog
    if (
      !hasThingsBoardInfo ||
      !initialFirmwareConfig.thingsboard.mqtt_broker ||
      !initialFirmwareConfig.thingsboard.device_access_token
    ) {
      setManualMqttUrl(machine.thingsboard_mqtt_url || "") // Pre-fill if partially available
      setManualAccessToken(machine.thingsboard_access_token || "") // Pre-fill if partially available
      setIsManualMqttDialogOpen(true)
      return // Stop here, open manual dialog instead
    }

    setFirmwareConfig(initialFirmwareConfig)
    setIsFirmwareDialogOpen(true)
  }

  // Renamed and modified: Now only saves to DB, no download
  const handleSaveFirmware = async () => {
    if (!selectedMachineForFirmware) return

    setIsSavingFirmware(true)
    try {
      const finalFirmwareConfig: FirmwareConfig = JSON.parse(JSON.stringify(firmwareConfig))

      // Clean up unused connectivity fields
      if (finalFirmwareConfig.connectivity.type === "WiFi") {
        delete finalFirmwareConfig.connectivity.ethernet
        delete finalFirmwareConfig.connectivity.cellular
        if (finalFirmwareConfig.connectivity.wifi?.ip_config === "DHCP") {
          delete finalFirmwareConfig.connectivity.wifi.static_ip
          delete finalFirmwareConfig.connectivity.wifi.static_gateway
          delete finalFirmwareConfig.connectivity.wifi.static_subnet
          delete finalFirmwareConfig.connectivity.wifi.static_dns1
          delete finalFirmwareConfig.connectivity.wifi.static_dns2
        }
      } else if (finalFirmwareConfig.connectivity.type === "Ethernet") {
        delete finalFirmwareConfig.connectivity.wifi
        delete finalFirmwareConfig.connectivity.cellular
        if (finalFirmwareConfig.connectivity.ethernet?.ip_config === "DHCP") {
          delete finalFirmwareConfig.connectivity.ethernet.static_ip
          delete finalFirmwareConfig.connectivity.ethernet.static_gateway
          delete finalFirmwareConfig.connectivity.ethernet.static_subnet
          delete finalFirmwareConfig.connectivity.ethernet.static_dns1
          delete finalFirmwareConfig.connectivity.ethernet.static_dns2
        }
      } else if (finalFirmwareConfig.connectivity.type === "5G") {
        delete finalFirmwareConfig.connectivity.wifi
        delete finalFirmwareConfig.connectivity.ethernet
      }

      // Ensure DOs are correctly set based on profile before generating
      if (finalFirmwareConfig.io_config.profile === "Standard") {
        finalFirmwareConfig.io_config.digital_outputs = {
          DO1: "Machine Cycle Running",
          DO2: "General Machine Alarm",
          DO3: "Mold Open/Closed Status",
          DO4: "Material Hopper Low",
          DO5: "Part Ejection Confirmed",
          DO6: "Safety Door Open",
        }
      }

      const firmwareJson = JSON.stringify(finalFirmwareConfig, null, 2)
      console.log("Saving firmware JSON to DB:", firmwareJson) // Debugging log

      const supabaseClient = supabase()
      if (!supabaseClient) {
        throw new Error("Supabase client not configured")
      }

      // Update machine with firmware JSON AND ThingsBoard connection details
      const { error: updateError } = await supabaseClient
        .from("machines")
        .update({
          firmware: firmwareJson as any,
          thingsboard_mqtt_url: `${finalFirmwareConfig.thingsboard.mqtt_broker}:${finalFirmwareConfig.thingsboard.mqtt_port}`, // Reconstruct URL
          thingsboard_access_token: finalFirmwareConfig.thingsboard.device_access_token,
        })
        .eq("id", selectedMachineForFirmware.id)

      if (updateError) {
        throw updateError
      }

      toast({
        title: "Firmware gespeichert",
        description: `Firmware für ${selectedMachineForFirmware.name} wurde erfolgreich in der Datenbank gespeichert.`,
      })
      setIsFirmwareDialogOpen(false)
      refetch() // Re-fetch to update the table with the new firmware status
    } catch (error: any) {
      console.error("Error saving firmware:", error)
      toast({
        title: "Fehler",
        description: `Fehler beim Speichern der Firmware: ${error.message || "Unbekannter Fehler"}`,
        variant: "destructive",
      })
    } finally {
      setIsSavingFirmware(false)
    }
  }

  // NEW: Function to handle downloading the firmware
  const handleDownloadFirmware = (machine: MachineType) => {
    if (!machine.firmware) {
      toast({
        title: "Keine Firmware vorhanden",
        description: "Es ist keine Firmware-Konfiguration für diese Maschine gespeichert.",
        variant: "destructive",
      })
      return
    }

    try {
      const firmwareJson = machine.firmware as string
      const blob = new Blob([firmwareJson], { type: "application/json" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `firmware_config_${machine.name?.replace(/\s/g, "_") || machine.id}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      toast({
        title: "Firmware heruntergeladen",
        description: `Firmware für ${machine.name} wurde erfolgreich heruntergeladen.`,
      })
    } catch (error: any) {
      console.error("Error downloading firmware:", error)
      toast({
        title: "Fehler",
        description: `Fehler beim Herunterladen der Firmware: ${error.message || "Unbekannter Fehler"}`,
        variant: "destructive",
      })
    }
  }

  // Helper for Static IP fields
  const renderStaticIpFields = (
    configPath: "wifi" | "ethernet",
    currentConfig: FirmwareConfig["connectivity"]["wifi"] | FirmwareConfig["connectivity"]["ethernet"],
  ) => {
    if (currentConfig?.ip_config === "Static") {
      return (
        <>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor={`${configPath}_static_ip`} className="text-right">
              IP Adresse
            </Label>
            <Input
              id={`${configPath}_static_ip`}
              value={currentConfig.static_ip || ""}
              onChange={(e) =>
                setFirmwareConfig((prev) => ({
                  ...prev,
                  connectivity: {
                    ...prev.connectivity,
                    [configPath]: { ...currentConfig, static_ip: e.target.value },
                  },
                }))
              }
              className="col-span-3"
              placeholder="z.B. 192.168.1.100"
              required
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor={`${configPath}_static_gateway`} className="text-right">
              Gateway
            </Label>
            <Input
              id={`${configPath}_static_gateway`}
              value={currentConfig.static_gateway || ""}
              onChange={(e) =>
                setFirmwareConfig((prev) => ({
                  ...prev,
                  connectivity: {
                    ...prev.connectivity,
                    [configPath]: { ...currentConfig, static_gateway: e.target.value },
                  },
                }))
              }
              className="col-span-3"
              placeholder="z.B. 192.168.1.1"
              required
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor={`${configPath}_static_subnet`} className="text-right">
              Subnetzmaske
            </Label>
            <Input
              id={`${configPath}_static_subnet`}
              value={currentConfig.static_subnet || ""}
              onChange={(e) =>
                setFirmwareConfig((prev) => ({
                  ...prev,
                  connectivity: {
                    ...prev.connectivity,
                    [configPath]: { ...currentConfig, static_subnet: e.target.value },
                  },
                }))
              }
              className="col-span-3"
              placeholder="z.B. 255.255.255.0"
              required
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor={`${configPath}_static_dns1`} className="text-right">
              DNS Server 1
            </Label>
            <Input
              id={`${configPath}_static_dns1`}
              value={currentConfig.static_dns1 || ""}
              onChange={(e) =>
                setFirmwareConfig((prev) => ({
                  ...prev,
                  connectivity: {
                    ...prev.connectivity,
                    [configPath]: { ...currentConfig, static_dns1: e.target.value },
                  },
                }))
              }
              className="col-span-3"
              placeholder="z.B. 8.8.8.8"
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor={`${configPath}_static_dns2`} className="text-right">
              DNS Server 2
            </Label>
            <Input
              id={`${configPath}_static_dns2`}
              value={currentConfig.static_dns2 || ""}
              onChange={(e) =>
                setFirmwareConfig((prev) => ({
                  ...prev,
                  connectivity: {
                    ...prev.connectivity,
                    [configPath]: { ...currentConfig, static_dns2: e.target.value },
                  },
                }))
              }
              className="col-span-3"
              placeholder="z.B. 8.8.4.4"
            />
          </div>
        </>
      )
    }
    return null
  }

  // NEW: Function to handle manual MQTT submission
  const handleManualMqttSubmit = () => {
    if (!selectedMachineForFirmware) return

    try {
      const url = new URL(manualMqttUrl)
      const broker = `${url.protocol}//${url.hostname}`
      const port = url.port ? Number.parseInt(url.port) : url.protocol === "mqtts:" ? 8883 : 1883

      // Update the selected machine's ThingsBoard details in the DB
      // This is crucial so the next time the dialog opens, it uses the saved values
      const supabaseClient = supabase()
      if (!supabaseClient) {
        throw new Error("Supabase client not configured")
      }

      supabaseClient
        .from("machines")
        .update({
          thingsboard_mqtt_url: manualMqttUrl,
          thingsboard_access_token: manualAccessToken,
        })
        .eq("id", selectedMachineForFirmware.id)
        .then(({ error: updateError }) => {
          if (updateError) {
            console.error("Error updating machine with manual MQTT details:", updateError.message)
            toast({
              title: "Fehler",
              description: `Fehler beim Speichern der manuellen MQTT-Details: ${updateError.message}`,
              variant: "destructive",
            })
            return
          }

          // Update the firmwareConfig state for the main dialog
          setFirmwareConfig((prev) => ({
            ...prev,
            thingsboard: {
              ...prev.thingsboard,
              mqtt_broker: broker,
              mqtt_port: port,
              device_access_token: manualAccessToken,
            },
          }))

          setIsManualMqttDialogOpen(false)
          setIsFirmwareDialogOpen(true)
          refetch() // Re-fetch to update local state with new DB values
        })
    } catch (e: any) {
      toast({
        title: "Ungültige MQTT URL",
        description: `Bitte geben Sie eine gültige MQTT Broker URL ein (z.B. mqtt://yourbroker.com:1883). Fehler: ${e.message}`,
        variant: "destructive",
      })
    }
  }

  const handleEditMachine = (machine: MachineType) => {
    setEditedMachine(machine as Machine)
    setIsEditDialogOpen(true)
  }

  const handleUpdateMachine = async () => {
    if (editedMachine) {
      const result = await updateMachine(editedMachine.id, {
        name: editedMachine.name,
        location: editedMachine.location,
        status: editedMachine.status,
        firmware_version: editedMachine.firmware_version,
      })
      if (result.success) {
        toast({
          title: 'Maschine aktualisiert',
          description: `Maschine ${editedMachine.name} wurde erfolgreich aktualisiert.`,
        })
        setIsEditDialogOpen(false)
        setEditedMachine(null)
        refetch()
      } else {
        toast({
          title: 'Fehler beim Aktualisieren',
          description: result.error || 'Ein Fehler ist aufgetreten.',
          variant: 'destructive',
        })
      }
    }
  }

  const handleDeleteMachine = (machine: MachineType) => {
    setMachineToDelete(machine as Machine)
    setIsDeleteDialogOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (machineToDelete) {
      const result = await deleteMachine(machineToDelete.id)
      if (result.success) {
        toast({
          title: 'Maschine gelöscht',
          description: `Maschine ${machineToDelete.name} wurde erfolgreich gelöscht.`,
        })
        setIsDeleteDialogOpen(false)
        setMachineToDelete(null)
        refetch()
      } else {
        toast({
          title: 'Fehler beim Löschen',
          description: result.error || 'Ein Fehler ist aufgetreten.',
          variant: 'destructive',
        })
      }
    }
  }

  const handleGenerateFirmware = (machine: MachineType) => {
    setSelectedMachineForFirmware(machine);

    // Check if MQTT URL and Access Token are available
    if (!machine.thingsboard_mqtt_url || !machine.thingsboard_access_token) {
      // Open manual input dialog if data is missing
      setManualMqttInput({
        mqttBrokerUrl: '',
        mqttPort: '',
        accessToken: '',
      });
      setIsManualMqttInputOpen(true);
    } else {
      // Proceed to firmware config dialog if data is present
      setIsFirmwareConfigDialogOpen(true);
    }
  };

  const handleSaveManualMqttInput = async () => {
    if (selectedMachineForFirmware) {
      const newMqttUrl = `mqtt://${manualMqttInput.mqttBrokerUrl}:${manualMqttInput.mqttPort}?token=${manualMqttInput.accessToken}`;
      const result = await updateMachine(selectedMachineForFirmware.id, {
        thingsboard_mqtt_url: newMqttUrl,
        thingsboard_access_token: manualMqttInput.accessToken,
      });

      if (result.success) {
        toast({
          title: 'MQTT-Informationen gespeichert',
          description: 'Die MQTT-Verbindungsinformationen wurden aktualisiert.',
        });
        setIsManualMqttInputOpen(false);
        refetch(); // Refetch to get updated machine data
        // Now open the firmware config dialog with the newly saved data
        setSelectedMachineForFirmware({
          ...selectedMachineForFirmware,
          thingsboard_mqtt_url: newMqttUrl,
          thingsboard_access_token: manualMqttInput.accessToken,
        } as MachineType);
        setIsFirmwareConfigDialogOpen(true);
      } else {
        toast({
          title: 'Fehler beim Speichern',
          description: result.error || 'Ein Fehler ist aufgetreten.',
          variant: 'destructive',
        });
      }
    }
  };


  const handleCopyFirmwareConfig = () => {
    const configText = `
#define WIFI_SSID "YOUR_WIFI_SSID"
#define WIFI_PASSWORD "YOUR_WIFI_PASSWORD"

#define THINGSBOARD_MQTT_BROKER "${firmwareConfigState.mqttBrokerUrl}"
#define THINGSBOARD_MQTT_PORT ${firmwareConfigState.mqttPort}
#define THINGSBOARD_ACCESS_TOKEN "${firmwareConfigState.accessToken}"

#define DEVICE_NAME "${firmwareConfigState.deviceName}"
#define DEVICE_TYPE "${firmwareConfigState.deviceType}"

// Other configurations like telemetry intervals, etc.
#define TELEMETRY_INTERVAL_MS 5000
    `
    navigator.clipboard.writeText(configText)
    toast({
      title: 'Firmware-Konfiguration kopiert',
      description: 'Die Konfiguration wurde in die Zwischenablage kopiert.',
    })
    setIsFirmwareConfigDialogOpen(false)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Lade Maschinen...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center text-red-600">
        <p>Fehler beim Laden der Maschinen: {error}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Maschinenpark</h1>
        <Dialog open={isAddMachineDialogOpen} onOpenChange={setIsAddMachineDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => setIsAddMachineDialogOpen(true)}>
              <PlusCircle className="mr-2 h-4 w-4" /> Neue Maschine anlegen
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Neue Maschine anlegen</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAddMachine} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Name</Label>
                  <Input
                    id="name"
                    value={newMachine.name}
                    onChange={(e) => setNewMachine({ ...newMachine, name: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="manufacturer">Hersteller</Label>
                  <Input
                    id="manufacturer"
                    value={newMachine.manufacturer}
                    onChange={(e) => setNewMachine({ ...newMachine, manufacturer: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="type">Typ</Label>
                  <Input
                    id="type"
                    value={newMachine.type}
                    onChange={(e) => setNewMachine({ ...newMachine, type: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="yearBuilt">Baujahr</Label>
                  <Input
                    id="yearBuilt"
                    type="number"
                    value={newMachine.year_built}
                    onChange={(e) => setNewMachine({ ...newMachine, year_built: Number.parseInt(e.target.value) })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="mountingDimensionsX">Aufspannmaß X (mm)</Label>
                  <Input
                    id="mountingDimensionsX"
                    type="number"
                    value={newMachine.mounting_dimensions_x}
                    onChange={(e) =>
                      setNewMachine({ ...newMachine, mounting_dimensions_x: Number.parseInt(e.target.value) })
                    }
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="mountingDimensionsY">Aufspannmaß Y (mm)</Label>
                  <Input
                    id="mountingDimensionsY"
                    type="number"
                    value={newMachine.mounting_dimensions_y}
                    onChange={(e) =>
                      setNewMachine({ ...newMachine, mounting_dimensions_y: Number.parseInt(e.target.value) })
                    }
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="shotWeight">Schussgewicht (g)</Label>
                  <Input
                    id="shotWeight"
                    type="number"
                    value={newMachine.shot_weight}
                    onChange={(e) => setNewMachine({ ...newMachine, shot_weight: Number.parseInt(e.target.value) })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="output">Ausbringung (Teile/min)</Label>
                  <Input
                    id="output"
                    type="number"
                    value={newMachine.output}
                    onChange={(e) => setNewMachine({ ...newMachine, output: Number.parseInt(e.target.value) })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="openingStroke">Öffnungsweg (mm)</Label>
                  <Input
                    id="openingStroke"
                    type="number"
                    value={newMachine.opening_stroke}
                    onChange={(e) => setNewMachine({ ...newMachine, opening_stroke: Number.parseInt(e.target.value) })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="centering">Zentrierung</Label>
                  <Select
                    value={newMachine.centering || ""}
                    onValueChange={(value) => setNewMachine({ ...newMachine, centering: value })}
                  >
                    <SelectTrigger id="centering">
                      <SelectValue placeholder="Zentrierung auswählen" />
                    </SelectTrigger>
                    <SelectContent>
                      {centeringOptions.map((option) => (
                        <SelectItem key={option} value={option}>
                          {option}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="location">Standort</Label>
                  <Input
                    id="location"
                    value={newMachine.location}
                    onChange={(e) => setNewMachine({ ...newMachine, location: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fixedTool">Festes Werkzeug</Label>
                  <Select
                    value={newMachine.fixed_tool_id || ""}
                    onValueChange={(value) =>
                      setNewMachine({ ...newMachine, fixed_tool_id: value === "none" ? null : value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Werkzeug auswählen" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Kein Werkzeug</SelectItem>
                      {tools.map((tool) => (
                        <SelectItem key={tool.id} value={tool.id}>
                          {tool.product || tool.id} - {tool.material || "Unbekanntes Material"}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="profile">Profil</Label>
                  <Select
                    value={newMachine.profile}
                    onValueChange={(value) => setNewMachine({ ...newMachine, profile: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Wählen Sie ein Profil" />
                    </SelectTrigger>
                    <SelectContent>
                      {machineProfiles.map((profile) => (
                        <SelectItem key={profile} value={profile}>
                          {profile}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Gateway- und Konfigurationseinstellungen</Label>
                <div className="flex space-x-2">
                  <Input value={newMachine.gateway_settings || ""} readOnly placeholder="Gateway-Einstellungen" />
                  <Input value={newMachine.config_settings || ""} readOnly placeholder="Konfigurations-Einstellungen" />
                  <Button type="button" onClick={handleImportSettings}>
                    <Download className="mr-2 h-4 w-4" />
                    Importieren
                  </Button>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Maschinenclient</Label>
                <div className="flex space-x-2">
                  <Input
                    value={newMachine.client_linked ? "Client verknüpft" : "Kein Client verknüpft"}
                    readOnly
                    className="flex-grow"
                  />
                  <Button type="button" onClick={handleGenerateClient} disabled={newMachine.client_linked}>
                    <LinkIcon className="mr-2 h-4 w-4" />
                    Client generieren
                  </Button>
                </div>
              </div>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Maschine hinzufügen
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Maschinenübersicht</CardTitle>
        </CardHeader>
        <CardContent>
          <Input
            placeholder="Suche nach Maschinen-ID, Name, Hersteller oder Typ..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="mb-4"
          />
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Maschinen ID</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Hersteller</TableHead>
                <TableHead>Typ</TableHead>
                <TableHead>Baujahr</TableHead>
                <TableHead>Aufspannmaß</TableHead>
                <TableHead>Schussgewicht</TableHead>
                <TableHead>Ausbringung</TableHead>
                <TableHead>Standort</TableHead>
                <TableHead>Werkzeug aktuell</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Firmware</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredMachines.map((machine) => (
                <TableRow key={machine.id}>
                  <TableCell>{machine.id}</TableCell>
                  <TableCell>{machine.name}</TableCell>
                  <TableCell>{machine.manufacturer}</TableCell>
                  <TableCell>{machine.type}</TableCell>
                  <TableCell>{machine.year_built}</TableCell>
                  <TableCell>
                    {machine.mounting_dimensions_x}x{machine.mounting_dimensions_y} mm
                  </TableCell>
                  <TableCell>{machine.shot_weight} g</TableCell>
                  <TableCell>{machine.output} Teile/min</TableCell>
                  <TableCell>{machine.location}</TableCell>
                  <TableCell>
                    {machine.fixed_tool_id && (
                      <Link href={`/tools#${machine.fixed_tool_id}`} className="text-blue-600 hover:underline">
                        {machine.fixed_tool_id}
                      </Link>
                    )}
                  </TableCell>
                  <TableCell>
                    <Link href={`/machine-status#${machine.id}`} className="text-blue-600 hover:underline">
                      {machine.status}
                    </Link>
                  </TableCell>
                  <TableCell className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleGenerateFirmwareClick(machine)}
                      // Button is always clickable now, logic for opening manual dialog is inside handler
                    >
                      <Settings className="mr-2 h-4 w-4" />
                      {machine.firmware ? "Firmware bearbeiten" : "Firmware generieren"}
                    </Button>
                    {machine.firmware && ( // Only show download button if firmware exists
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDownloadFirmware(machine)}
                        title="Firmware herunterladen"
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* NEW: Firmware Generation Dialog */}
      <Dialog open={isFirmwareDialogOpen} onOpenChange={setIsFirmwareDialogOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Firmware für {selectedMachineForFirmware?.name}</DialogTitle>
            <DialogDescription>
              Konfigurieren Sie die Einstellungen für die Geräte-Firmware.
              <br />
              <span className="font-semibold text-red-500">Wichtig:</span> Den ThingsBoard Geräte-Zugriffstoken finden
              Sie in ThingsBoard unter "Geräte" &gt; "[Gerätename]" &gt; "Details" &gt; "Zugriffstoken".
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-6 py-4">
            {/* Connectivity Section */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">1. Konnektivität</h3>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="connectivity_type" className="text-right">
                  Typ
                </Label>
                <Select
                  value={firmwareConfig.connectivity.type}
                  onValueChange={(value: "WiFi" | "Ethernet" | "5G") => {
                    const newConnectivity: FirmwareConfig["connectivity"] = { type: value }
                    if (value === "WiFi") {
                      newConnectivity.wifi = { ssid: "", password: "", ip_config: "DHCP" }
                    } else if (value === "Ethernet") {
                      newConnectivity.ethernet = { ip_config: "DHCP" }
                    } else if (value === "5G") {
                      newConnectivity.cellular = { apn: "" }
                    }
                    setFirmwareConfig({ ...firmwareConfig, connectivity: newConnectivity })
                  }}
                >
                  <SelectTrigger id="connectivity_type" className="col-span-3">
                    <SelectValue placeholder="Konnektivitätstyp auswählen" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="WiFi">WiFi</SelectItem>
                    <SelectItem value="Ethernet">Ethernet</SelectItem>
                    <SelectItem value="5G">5G</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* WiFi Specific Fields */}
              {firmwareConfig.connectivity.type === "WiFi" && firmwareConfig.connectivity.wifi && (
                <>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="wifi_ssid" className="text-right">
                      WiFi SSID
                    </Label>
                    <Input
                      id="wifi_ssid"
                      value={firmwareConfig.connectivity.wifi.ssid || ""}
                      onChange={(e) =>
                        setFirmwareConfig((prev) => ({
                          ...prev,
                          connectivity: {
                            ...prev.connectivity,
                            wifi: { ...prev.connectivity.wifi!, ssid: e.target.value },
                          },
                        }))
                      }
                      className="col-span-3"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="wifi_password" className="text-right">
                      WiFi Passwort
                    </Label>
                    <Input
                      id="wifi_password"
                      type="password"
                      value={firmwareConfig.connectivity.wifi.password || ""}
                      onChange={(e) =>
                        setFirmwareConfig((prev) => ({
                          ...prev,
                          connectivity: {
                            ...prev.connectivity,
                            wifi: { ...prev.connectivity.wifi!, password: e.target.value },
                          },
                        }))
                      }
                      className="col-span-3"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="wifi_ip_config" className="text-right">
                      IP Konfiguration
                    </Label>
                    <Select
                      value={firmwareConfig.connectivity.wifi.ip_config}
                      onValueChange={(value: "DHCP" | "Static") =>
                        setFirmwareConfig((prev) => ({
                          ...prev,
                          connectivity: {
                            ...prev.connectivity,
                            wifi: { ...prev.connectivity.wifi!, ip_config: value },
                          },
                        }))
                      }
                    >
                      <SelectTrigger id="wifi_ip_config" className="col-span-3">
                        <SelectValue placeholder="IP Konfiguration auswählen" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="DHCP">DHCP</SelectItem>
                        <SelectItem value="Static">Statisch</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {renderStaticIpFields("wifi", firmwareConfig.connectivity.wifi)}
                </>
              )}

              {/* Ethernet Specific Fields */}
              {firmwareConfig.connectivity.type === "Ethernet" && firmwareConfig.connectivity.ethernet && (
                <>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="ethernet_ip_config" className="text-right">
                      IP Konfiguration
                    </Label>
                    <Select
                      value={firmwareConfig.connectivity.ethernet.ip_config}
                      onValueChange={(value: "DHCP" | "Static") =>
                        setFirmwareConfig((prev) => ({
                          ...prev,
                          connectivity: {
                            ...prev.connectivity,
                            ethernet: { ...prev.connectivity.ethernet!, ip_config: value },
                          },
                        }))
                      }
                    >
                      <SelectTrigger id="ethernet_ip_config" className="col-span-3">
                        <SelectValue placeholder="IP Konfiguration auswählen" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="DHCP">DHCP</SelectItem>
                        <SelectItem value="Static">Statisch</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {renderStaticIpFields("ethernet", firmwareConfig.connectivity.ethernet)}
                </>
              )}

              {/* 5G Specific Fields */}
              {firmwareConfig.connectivity.type === "5G" && firmwareConfig.connectivity.cellular && (
                <>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="cellular_apn" className="text-right">
                      APN
                    </Label>
                    <Input
                      id="cellular_apn"
                      value={firmwareConfig.connectivity.cellular.apn || ""}
                      onChange={(e) =>
                        setFirmwareConfig((prev) => ({
                          ...prev,
                          connectivity: {
                            ...prev.connectivity,
                            cellular: { ...prev.connectivity.cellular!, apn: e.target.value },
                          },
                        }))
                      }
                      className="col-span-3"
                      placeholder="z.B. internet.telekom.de"
                      required
                    />
                  </div>
                  {/* Optional: SIM PIN if needed */}
                  {/* <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="cellular_sim_pin" className="text-right">
                      SIM PIN (Optional)
                    </Label>
                    <Input
                      id="cellular_sim_pin"
                      type="password"
                      value={firmwareConfig.connectivity.cellular.sim_pin || ""}
                      onChange={(e) =>
                        setFirmwareConfig((prev) => ({
                          ...prev,
                          connectivity: {
                            ...prev.connectivity,
                            cellular: { ...prev.connectivity.cellular!, sim_pin: e.target.value },
                          },
                        }))
                      }
                      className="col-span-3"
                    />
                  </div> */}
                </>
              )}
            </div>

            {/* ThingsBoard Settings Section */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">2. ThingsBoard Einstellungen</h3>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="mqtt_broker" className="text-right">
                  MQTT Broker URL
                </Label>
                <Input
                  id="mqtt_broker"
                  value={firmwareConfig.thingsboard.mqtt_broker}
                  readOnly // Made read-only
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="mqtt_port" className="text-right">
                  MQTT Port
                </Label>
                <Input
                  id="mqtt_port"
                  type="number"
                  value={firmwareConfig.thingsboard.mqtt_port}
                  readOnly // Made read-only
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="device_access_token" className="text-right">
                  Geräte-Zugriffstoken
                </Label>
                <Input
                  id="device_access_token"
                  value={firmwareConfig.thingsboard.device_access_token}
                  onChange={(e) =>
                    setFirmwareConfig({
                      ...firmwareConfig,
                      thingsboard: { ...firmwareConfig.thingsboard, device_access_token: e.target.value },
                    })
                  }
                  className="col-span-3"
                  placeholder="Hier den ThingsBoard Zugriffstoken eingeben"
                  required
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="telemetry_interval_ms" className="text-right">
                  Telemetrie-Intervall (ms)
                </Label>
                <Input
                  id="telemetry_interval_ms"
                  type="number"
                  value={firmwareConfig.intervals.telemetry_interval_ms}
                  onChange={(e) =>
                    setFirmwareConfig({
                      ...firmwareConfig,
                      intervals: {
                        ...firmwareConfig.intervals,
                        telemetry_interval_ms: Number.parseInt(e.target.value),
                      },
                    })
                  }
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="attribute_request_interval_ms" className="text-right">
                  Attribut-Anfrage-Intervall (ms)
                </Label>
                <Input
                  id="attribute_request_interval_ms"
                  type="number"
                  value={firmwareConfig.intervals.attribute_request_interval_ms}
                  onChange={(e) =>
                    setFirmwareConfig({
                      ...firmwareConfig,
                      intervals: {
                        ...firmwareConfig.intervals,
                        attribute_request_interval_ms: Number.parseInt(e.target.value),
                      },
                    })
                  }
                  className="col-span-3"
                />
              </div>
            </div>

            {/* I/O Configuration Section */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">3. I/O Konfiguration</h3>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="io_profile" className="text-right">
                  Profil
                </Label>
                <Select
                  value={firmwareConfig.io_config.profile}
                  onValueChange={(value: "Standard" | "Advanced") => {
                    const newDigitalOutputs =
                      value === "Standard"
                        ? {
                            DO1: "Machine Cycle Running",
                            DO2: "General Machine Alarm",
                            DO3: "Mold Open/Closed Status",
                            DO4: "Material Hopper Low",
                            DO5: "Part Ejection Confirmed",
                            DO6: "Safety Door Open",
                          }
                        : { ...firmwareConfig.io_config.digital_outputs } // Keep current values if switching to Advanced
                    setFirmwareConfig({
                      ...firmwareConfig,
                      io_config: { profile: value, digital_outputs: newDigitalOutputs },
                    })
                  }}
                >
                  <SelectTrigger id="io_profile" className="col-span-3">
                    <SelectValue placeholder="I/O Profil auswählen" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Standard">Standard</SelectItem>
                    <SelectItem value="Advanced">Erweitert</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Digital Outputs */}
              {["DO1", "DO2", "DO3", "DO4", "DO5", "DO6"].map((doName) => (
                <div key={doName} className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor={`do_${doName.toLowerCase()}`} className="text-right">
                    {doName}
                  </Label>
                  <Input
                    id={`do_${doName.toLowerCase()}`}
                    value={
                      firmwareConfig.io_config.digital_outputs[
                        doName as keyof typeof firmwareConfig.io_config.digital_outputs
                      ]
                    }
                    onChange={(e) =>
                      setFirmwareConfig({
                        ...firmwareConfig,
                        io_config: {
                          ...firmwareConfig.io_config,
                          digital_outputs: {
                            ...firmwareConfig.io_config.digital_outputs,
                            [doName]: e.target.value,
                          },
                        },
                      })
                    }
                    readOnly={firmwareConfig.io_config.profile === "Standard"}
                    className={`col-span-3 ${firmwareConfig.io_config.profile === "Standard" ? "bg-muted" : ""}`}
                  />
                </div>
              ))}
            </div>

            {/* Read-only Machine ID */}
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="machine_id_display" className="text-right">
                Maschinen ID
              </Label>
              <Input id="machine_id_display" value={firmwareConfig.machine_id} readOnly className="col-span-3" />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setIsFirmwareDialogOpen(false)} variant="outline">
              Abbrechen
            </Button>
            <Button
              onClick={handleSaveFirmware} // Changed to handleSaveFirmware
              disabled={isSavingFirmware || !firmwareConfig.thingsboard.device_access_token}
            >
              {isSavingFirmware && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {selectedMachineForFirmware?.firmware ? "Firmware speichern" : "Firmware generieren & speichern"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* NEW: Manual MQTT Input Dialog */}
      <Dialog open={isManualMqttDialogOpen} onOpenChange={setIsManualMqttDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>ThingsBoard Verbindungsinformationen fehlen</DialogTitle>
            <DialogDescription>
              Die MQTT Broker URL oder der Geräte-Zugriffstoken für diese Maschine fehlen in der Datenbank. Bitte geben
              Sie diese manuell ein, um die Firmware zu konfigurieren.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="manual_mqtt_url" className="text-right">
                MQTT Broker URL
              </Label>
              <Input
                id="manual_mqtt_url"
                value={manualMqttUrl}
                onChange={(e) => setManualMqttUrl(e.target.value)}
                className="col-span-3"
                placeholder="z.B. mqtt://yourbroker.com:1883"
                required
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="manual_access_token" className="text-right">
                Geräte-Zugriffstoken
              </Label>
              <Input
                id="manual_access_token"
                value={manualAccessToken}
                onChange={(e) => setManualAccessToken(e.target.value)}
                className="col-span-3"
                placeholder="Hier den ThingsBoard Zugriffstoken eingeben"
                required
              />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setIsManualMqttDialogOpen(false)} variant="outline">
              Abbrechen
            </Button>
            <Button onClick={handleManualMqttSubmit} disabled={!manualMqttUrl || !manualAccessToken}>
              Bestätigen & Fortfahren
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
