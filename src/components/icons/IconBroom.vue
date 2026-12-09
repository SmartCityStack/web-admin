<template>
    <svg :stroke="props.color" :width="props.size" :height="props.size" viewBox="0 0 512 512" version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" xml:space="preserve" xmlns:serif="http://www.serif.com/" style="fill-rule:evenodd;clip-rule:evenodd;stroke-linecap:round;stroke-linejoin:round;stroke-miterlimit:1.5;">
    <g transform="matrix(1,0,0,1,-3056.77,-2453.65)">
        <g id="ZKE" transform="matrix(32,0,0,2,3056.77,2453.65)">
            <g transform="matrix(0.0378554,0,0,0.565565,-138.731,-1423.75)">
                <g transform="matrix(1.51699,0,0,0.774896,-1103.32,593.105)">
                    <rect x="3256.81" y="2533.2" width="16.716" height="265.117" style="fill:none;stroke:white;stroke-width:2.89px;"/>
                </g>
                <g transform="matrix(3.49774,0,0,0.109892,-7570.81,2483.13)">
                    <rect x="3256.81" y="2533.2" width="16.716" height="265.117" style="fill:none;stroke:white;stroke-width:1.39px;"/>
                </g>
                <g transform="matrix(8.21676,0,0,0.187982,-22979.2,2314.44)">
                    <path d="M3270.86,2533.2C3272.33,2533.2 3273.52,2588.96 3273.52,2657.74L3273.52,2798.31L3256.81,2798.31L3256.81,2657.74C3256.81,2588.96 3258,2533.2 3259.47,2533.2L3270.86,2533.2Z" style="fill:none;stroke:white;stroke-width:0.59px;"/>
                </g>
                <path d="M3791.05,2840.48C3791.05,2840.48 3804.06,2899.74 3741.21,2927.74C3729.84,2932.81 3862.58,2931.1 3862.58,2931.1C3862.58,2931.1 3914.7,2898.6 3910.4,2840.48" style="fill:none;stroke:white;stroke-width:3.56px;"/>
                <path d="M3820.67,2874.3C3820.67,2874.3 3832.21,2896.58 3792.97,2931.28" style="fill:none;stroke:white;stroke-width:3.56px;"/>
                <path d="M3868.54,2874.3C3868.54,2874.3 3865.86,2912.15 3837.23,2931.28" style="fill:none;stroke:white;stroke-width:3.56px;"/>
                <path d="M3813.22,2815.56L3884.28,2815.56" style="fill:none;stroke:white;stroke-width:3.56px;"/>
                <g transform="matrix(1,0,0,1,1.07218,1.60486)">
                    <path d="M3953.39,2889.79C3953.08,2889.82 3952.76,2889.83 3952.43,2889.83C3945.63,2889.83 3940.11,2884.3 3940.11,2877.5C3940.11,2870.69 3945.63,2865.17 3952.43,2865.17C3952.85,2865.17 3953.27,2865.19 3953.67,2865.23C3955.67,2861.12 3959.89,2858.29 3964.76,2858.29C3971.57,2858.29 3977.09,2863.81 3977.09,2870.62C3977.09,2873.3 3976.23,2875.79 3974.77,2877.82C3976.23,2879.85 3977.09,2882.34 3977.09,2885.02C3977.09,2891.83 3971.57,2897.35 3964.76,2897.35C3959.65,2897.35 3955.26,2894.23 3953.39,2889.79Z" style="fill:none;stroke:white;stroke-width:3.56px;"/>
                </g>
                <g transform="matrix(1,0,0,1,4.77359,2.21721)">
                    <circle cx="3995.01" cy="2847.68" r="11.878" style="fill:none;stroke:white;stroke-width:3.56px;"/>
                </g>
                <g transform="matrix(0.5,0,0,0.5,1967.98,1391.72)">
                    <circle cx="3995.01" cy="2847.68" r="11.878" style="fill:none;stroke:white;stroke-width:7.11px;"/>
                </g>
                <g transform="matrix(0.5,0,0,0.5,1932.7,1482.33)">
                    <circle cx="3995.01" cy="2847.68" r="11.878" style="fill:none;stroke:white;stroke-width:7.11px;"/>
                </g>
            </g>
        </g>
    </g>
</svg>
</template>
<script setup>
	const props = defineProps({
		color:{
			default: 'red'
			// default: '#000'
		},
        size: {
            default: 45
        }
	})
</script>