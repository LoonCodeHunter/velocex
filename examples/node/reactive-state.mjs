import { signal, computed } from 'velocex/core';

const quantity = signal(2);
const unitPrice = signal(12);
const subtotal = computed(() => quantity.value * unitPrice.value, [quantity, unitPrice]);

const unsubscribe = subtotal.subscribe(value => {
  console.log(`Updated subtotal: $${value}`);
});

quantity.value = 3;
unitPrice.value = 10;
console.log(`Current subtotal: $${subtotal.value}`);

unsubscribe();
subtotal.dispose();
quantity.dispose();
unitPrice.dispose();
