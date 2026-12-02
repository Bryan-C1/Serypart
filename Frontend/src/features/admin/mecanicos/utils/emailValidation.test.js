import assert from "node:assert/strict";
import test from "node:test";
import backendEmailValidation from "../../../../../../Backend/src/models/mecanicos-email-validation.js";
import { getEmailValidation } from "./emailValidation.js";

const misspelledEmails = [
  ["ana@gml.com", "gmail.com"],
  ["caro123@g.com", "gmail.com"],
  ["ana@gma.con", "gmail.com"],
  ["ana@hotm.com", "hotmail.com"],
  ["ana@h.com", "hotmail.com"],
  ["ana@hotmal.com", "hotmail.com"],
  ["ana@hotmail.co", "hotmail.com"],
  ["ana@outl.com", "outlook.com"],
  ["ana@o.com", "outlook.com"],
  ["ana@outluk.com", "outlook.com"],
  ["ana@outlook.cmo", "outlook.com"],
  ["ana@y.com", "yahoo.com"],
  ["ana@ya.com", "yahoo.com"],
  ["ana@yaho0.com", "yahoo.com"],
  ["ana@yahoo.co", "yahoo.com"],
  ["carol23@ga.com", "gmail.com"],
  ["lilcaro95@gles.com", "gmail.com"],
  ["ana@gmaeil.com", "gmail.com"],
  ["ana@hotnail.com", "hotmail.com"],
  ["ana@outlokk.com", "outlook.com"],
  ["ana@yhaoo.com", "yahoo.com"],
  ["ana@iclould.com", "icloud.com"],
  ["ana@gmial.com", "gmail.com"],
  ["ana@gmai.com", "gmail.com"],
  ["ana@gholeil.com", "gmail.com"],
  ["ana@gli.com", "gmail.com"],
  ["ana@hotmial.com", "hotmail.com"],
  ["ana@outlok.com", "outlook.com"],
  ["ana@yaho.com", "yahoo.com"],
  ["ana@gmial.co.uk", "gmail.com"],
  ["ana@gmaill.com", "gmail.com"],
  ["ana@gmail.con", "gmail.com"],
  ["ana@gmail.cm", "gmail.com"],
  ["ana@yahoo.comm", "yahoo.com"],
];

test("accepts valid personal and institutional email addresses", () => {
  for (const email of [
    "ana.maria+ventas@gmail.com",
    "ana@hotmail.com",
    "ana@outlook.com",
    "ana@yahoo.com",
    "contacto@sena.edu.co",
    "usuario@mail.sena.edu.co",
    "ventas@empresa.co.uk",
    "info@mygmail.com",
    "ventas@outlookers.com",
    "soporte@myhotmail.com",
    "usuario@empresa.com",
  ]) {
    assert.equal(getEmailValidation(email).valid, true, email);
  }
});

test("rejects malformed addresses and invalid domain labels", () => {
  for (const email of [
    " ana@sena.edu.co",
    "ana@sena.edu.co ",
    "ana @sena.edu.co",
    "ana..maria@sena.edu.co",
    "ana@sena",
    "ana@co.uk",
    "ana@sena.c",
    "ana@sena.12",
    "ana@sena..edu.co",
    "ana@-sena.edu.co",
    "ana@sena-.edu.co",
    "ana@@sena.edu.co",
    "ana@sena.edu.c0",
    `${"a".repeat(39)}@sena.edu.co`,
  ]) {
    assert.equal(getEmailValidation(email).valid, false, email);
  }
});

test("suggests the expected provider and keeps frontend/backend rules aligned", () => {
  for (const [email, provider] of misspelledEmails) {
    const frontend = getEmailValidation(email);
    const backend = backendEmailValidation.getEmailValidation(email);
    assert.equal(frontend.valid, false, email);
    assert.equal(frontend.message, `¿Quisiste decir ${provider}?`, email);
    assert.deepEqual(
      { valid: backend.valid, message: backend.message },
      { valid: frontend.valid, message: frontend.message },
      email
    );
  }
});

test("frontend and backend agree on valid and malformed email edge cases", () => {
  const emails = [
    "contacto@sena.edu.co",
    "info@mygmail.com",
    "ana+tag@gmail.com",
    "ana@-sena.edu.co",
    "ana@sena.c",
    "ana@sena..edu.co",
    `${"a".repeat(38)}@sena.edu.co`,
    `${"a".repeat(39)}@sena.edu.co`,
  ];
  for (const email of emails) {
    const frontend = getEmailValidation(email);
    const backend = backendEmailValidation.getEmailValidation(email);
    assert.deepEqual(
      { valid: backend.valid, message: backend.message },
      { valid: frontend.valid, message: frontend.message },
      email
    );
  }
});

test("enforces the actual 50-character database limit", () => {
  const atLimit = `${"a".repeat(38)}@sena.edu.co`;
  const overLimit = `${"a".repeat(39)}@sena.edu.co`;
  assert.equal(atLimit.length, 50);
  assert.equal(getEmailValidation(atLimit).valid, true);
  assert.equal(getEmailValidation(overLimit).valid, false);
});
