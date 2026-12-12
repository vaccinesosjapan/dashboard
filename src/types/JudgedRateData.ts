export interface IJudgedRateData {
  latest_date: string
  data: {
    period: string
    certified_count: number
    repudiation_count: number
    total_count: number
    certified_rate: number
  }[]
}
