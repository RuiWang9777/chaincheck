// SEC 2 generator points and RFC 8032 §7.1. Only public test data.
export const K = '0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798'
export const J = '02c6047f9441ed7d6d3045406e95c07cd85c778e4b8cef3ca7abac09b95c709ee5'
export const R = '036b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296'
export const E = 'd75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a'
export const F = '3d4017c3e843895a92b70aa74d1b7ebc9c982ccf2ec4968cc0cd55f12af4660c'
export const raw = (s: string) => Buffer.from(s, 'hex')
