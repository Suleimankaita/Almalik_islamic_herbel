
import React from 'react';

const Generate_SKU = (): string => {
    const sku: number = Math.floor(100000 + Math.random() * 900000);

    return `Almalik-${sku}`;
};

export default Generate_SKU;
