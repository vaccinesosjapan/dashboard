<template>
  <div class="half-year-chart" @click="selectBar">
    <h3 class="chart-title">半年ごとの認定比率（件数合計から算出）</h3>
    <p class="mobile-chart-hint">棒をタップすると、選択した期間の詳細が表示されます。</p>
    <div v-if="selectedData" class="mobile-selected-data" aria-live="polite">
      <strong>{{ selectedData.period }}</strong>
      <span>認定比率 {{ selectedData.certified_rate.toFixed(1) }}%</span>
      <span>
        認定 {{ selectedData.certified_count.toLocaleString() }}件 /
        否認 {{ selectedData.repudiation_count.toLocaleString() }}件
        （合計 {{ selectedData.total_count.toLocaleString() }}件）
      </span>
    </div>
    <apexchart height="500" type="bar" :options="chartOptions" :series="series"></apexchart>
  </div>
</template>

<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { CertifiedColors } from '@/tools/BarColors'
import type { IJudgedRateData } from '@/types/JudgedRateData'

const props = defineProps<{
  data: IJudgedRateData['data']
}>()

const series = [{
  name: '認定比率',
  data: props.data.map((item) => item.certified_rate),
}]

const selectedDataPoint = shallowRef<number>()
const selectedData = computed(() => {
  if (selectedDataPoint.value === undefined) return undefined
  return props.data[selectedDataPoint.value]
})

const selectBar = (event: MouseEvent) => {
  const target = event.target
  const bar = target instanceof Element ? target.closest('.apexcharts-bar-area') : null
  const dataPointIndex = bar ? Number(bar.getAttribute('j')) : -1
  if (Number.isInteger(dataPointIndex) && dataPointIndex >= 0 && dataPointIndex < props.data.length) {
    selectedDataPoint.value = dataPointIndex
  }
}

const chartOptions = {
  chart: {
    type: 'bar',
    toolbar: { show: true },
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
  responsive: [{
    breakpoint: 768,
    options: {
      chart: {
        height: 440,
        toolbar: { show: true },
      },
      dataLabels: {
        enabled: false,
      },
      tooltip: {
        enabled: false,
      },
      xaxis: {
        labels: {
          rotate: -45,
          style: { fontSize: '10px' },
        },
        title: {
          offsetY: -30,
          style: { fontSize: '12px' },
        },
      },
    },
  }],
}
</script>

<style scoped>
.chart-title {
  margin: 0.5rem 0 0.25rem;
  font-size: 1.2rem;
  color: #212121;
}

.mobile-chart-hint {
  display: none;
}

.mobile-selected-data {
  display: none;
}

@media (max-width: 767px) {
  .chart-title {
    font-size: 1rem;
  }

  .mobile-chart-hint {
    display: block;
    margin-bottom: 0.25rem;
    font-size: 0.8rem;
  }

  .mobile-selected-data {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
    margin-bottom: 0.5rem;
    padding: 0.5rem 0.75rem;
    border-left: 3px solid #7560cf;
    background: #f5f5f5;
    color: #212121;
    font-size: 0.85rem;
    overflow-wrap: anywhere;
  }
}
</style>
