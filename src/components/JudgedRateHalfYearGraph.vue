<template>
  <apexchart height="500" type="bar" :options="chartOptions" :series="series"></apexchart>
</template>

<script setup lang="ts">
import { CertifiedColors } from '@/tools/BarColors'
import type { IJudgedRateData } from '@/types/JudgedRateData'

const props = defineProps<{
  data: IJudgedRateData['data']
}>()

const series = [{
  name: '認定比率',
  data: props.data.map((item) => item.certified_rate),
}]

const chartOptions = {
  chart: {
    type: 'bar',
    toolbar: { show: true },
  },
  title: {
    text: '半年ごとの認定比率（件数合計から算出）',
    offsetY: 20,
    style: { fontSize: '1.2rem', color: '#212121' },
  },
  colors: [CertifiedColors.CertifiedRate],
  plotOptions: {
    bar: {
      columnWidth: '60%',
      dataLabels: {
        position: 'top',
      },
    },
  },
  dataLabels: {
    enabled: true,
    offsetY: -48,
    formatter: (value: number, options: { dataPointIndex: number }) => {
      const item = props.data[options.dataPointIndex]
      return [`${value.toFixed(1)}%`, `${item.total_count.toLocaleString()}件`]
    },
    style: {
      fontSize: '14',
      fontWeight: 600,
      colors: ['#212121'],
    },
    background: {
      enabled: false,
    },
  },
  xaxis: {
    categories: props.data.map((item) => item.period),
    title: {
      text: '期間',
      style: { fontSize: '1rem', color: '#212121' },
    },
    labels: {
      rotate: -45,
    },
  },
  yaxis: {
    min: 0,
    max: 120,
    tickAmount: 6,
    title: {
      text: '認定比率 (%)',
      style: { fontSize: '1rem', color: CertifiedColors.CertifiedRate },
    },
    labels: {
      formatter: (value: number) => value.toFixed(0),
      style: { colors: [CertifiedColors.CertifiedRate] },
    },
  },
  tooltip: {
    y: {
      formatter: (value: number, options: { dataPointIndex: number }) => {
        const item = props.data[options.dataPointIndex]
        return `${value.toFixed(1)}%（認定 ${item.certified_count.toLocaleString()}件 / 否認 ${item.repudiation_count.toLocaleString()}件）`
      },
    },
  },
  grid: {
    yaxis: { lines: { show: true } },
  },
}
</script>
