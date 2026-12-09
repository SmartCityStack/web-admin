<template>
    <svg :stroke="props.color" :width="props.size" :height="props.size" viewBox="0 0 512 512" version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" xml:space="preserve" xmlns:serif="http://www.serif.com/" style="fill-rule:evenodd;clip-rule:evenodd;stroke-linecap:round;stroke-linejoin:round;stroke-miterlimit:1.5;">
    <g transform="matrix(1,0,0,1,-323.424,-3874.3)">
        <g id="Wind" transform="matrix(32,0,0,2,323.424,3874.3)">
            <g>
                <g transform="matrix(0.03125,0,0,0.5,-10.107,-1937.15)">
                    <path d="M706.711,4130.3L382.968,4130.3" style="fill:none;stroke:rgb(23,120,121);stroke-width:12.5px;"/>
                </g>
                <g transform="matrix(0.03125,0,0,0.5,-9.65126,-1940.32)">
                    <path d="M622.821,4067.34C622.821,4029.08 653.876,3998.03 692.127,3998.03C730.378,3998.03 761.434,4029.08 761.434,4067.34C761.434,4105.59 730.378,4136.64 692.127,4136.64" style="fill:none;stroke:rgb(23,120,121);stroke-width:12.5px;"/>
                </g>
                <g transform="matrix(0.0297831,0,0,-0.5,-9.54525,2220.17)">
                    <path d="M706.711,4130.3L382.968,4130.3" style="fill:none;stroke:rgb(23,120,121);stroke-width:12.8px;"/>
                </g>
                <g transform="matrix(0.0243979,-8.15797e-19,5.09873e-20,-0.397028,-5.38365,1797.39)">
                    <path d="M622.821,4067.34C622.821,4029.08 653.876,3998.03 692.127,3998.03C730.378,3998.03 761.434,4029.08 761.434,4067.34C761.434,4105.59 730.378,4136.64 692.127,4136.64" style="fill:none;stroke:rgb(23,120,121);stroke-width:15.87px;"/>
                </g>
                <g transform="matrix(0.0156196,0,0,0.249913,-4.12107,-931.776)">
                    <path d="M706.711,4130.3L382.968,4130.3" style="fill:none;stroke:rgb(23,120,121);stroke-width:25.01px;"/>
                </g>
                <g transform="matrix(0.0229379,0,0,0.367007,-9.13461,-1417.73)">
                    <path d="M622.821,4067.34C622.821,4029.08 653.876,3998.03 692.127,3998.03C730.378,3998.03 761.434,4029.08 761.434,4067.34C761.434,4105.59 730.378,4136.64 692.127,4136.64" style="fill:none;stroke:rgb(23,120,121);stroke-width:17.03px;"/>
                </g>
            </g>
        </g>
    </g>
</svg>


</template>
<script setup>
	const props = defineProps({
		color:{
			default: '#000'
		},
        size: {
            default: 45
        }
	})
</script>