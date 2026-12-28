"""Pure Python smoke for deterministic MinZX vendor adapter patching."""
import pathlib, sys, unittest
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]))
from vendor_patch import patch_minzx

SAMPLE=(pathlib.Path(__file__).resolve().parents[1]/'vendor/MinZX.js').read_text()

class PatchTests(unittest.TestCase):
 def test_idempotent_and_contains_guardrails(self):
  out=patch_minzx(SAMPLE)
  self.assertEqual(out,patch_minzx(out))
  self.assertIn('self._mdzxReady = true',out)
  self.assertIn('16384',out)
  self.assertIn('this._mdzxRAF',out)
  self.assertIn('this._mdzxDestroyed',out)
  self.assertIn('xhr.timeout = 10000',out)
  self.assertIn('xhr.onerror = xhr.ontimeout',out)
  self.assertIn('document.getElementById(canvasIdForScreen)',out)
  self.assertIn('this._cycleperiod = 69888',out)
  self.assertEqual(out,(pathlib.Path(__file__).resolve().parents[1]/'vendor/MinZX-mdzx.js').read_text())
  self.assertNotIn("loadRemoteBinaryFile('zx48.rom'",out)
 def test_upstream_changes_fail_closed(self):
  with self.assertRaises(RuntimeError):patch_minzx(SAMPLE.replace('new ZXKeyboard(window)','new ZXKeyboard(document)'))

if __name__=='__main__': unittest.main()
