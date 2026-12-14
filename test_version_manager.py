import tempfile
import unittest
from pathlib import Path
from version_manager import git, record, changes, LOG

class VersionTests(unittest.TestCase):
    def test_record_history_and_restore(self):
        with tempfile.TemporaryDirectory() as folder:
            root=Path(folder)/'site';root.mkdir()
            git('init','-b','main',root=root)
            git('config','user.name','Test Maintainer',root=root)
            git('config','user.email','test@local.invalid',root=root)
            (root/'产品.json').write_text('version one',encoding='utf-8')
            first=record('初始基线',['保存当前产品数据'],root)
            self.assertEqual(changes(root),[])
            self.assertIn('保存当前产品数据',(root/LOG).read_text(encoding='utf-8'))
            with self.assertRaises(ValueError): record('空版本',['没有文件改动'],root)
            old_log=(root/LOG).read_bytes()
            (root/LOG).write_bytes(old_log.replace(b'\n',b'\r\r\n'))
            (root/'产品.json').write_text('version two',encoding='utf-8')
            with self.assertRaises(ValueError): record('更新',[],root)
            second=record('更新产品',['修改产品介绍','验证记录写入'],root)
            updated=(root/LOG).read_bytes()
            self.assertTrue(updated.startswith(old_log))
            self.assertNotIn(b'\r',updated)
            self.assertNotEqual(first,second)
            self.assertEqual(git('show',first+':产品.json',root=root),'version one')
            self.assertEqual(changes(root),[])
            bundle=Path(folder)/'history.bundle'
            git('bundle','create',str(bundle),'--all',root=root)
            git('bundle','verify',str(bundle),root=root)
            restored=Path(folder)/'restored'
            git('clone',str(bundle),str(restored),root=root)
            self.assertEqual((restored/'产品.json').read_text(encoding='utf-8'),'version two')
            self.assertEqual(git('rev-list','--count','HEAD',root=restored).strip(),'2')

if __name__=='__main__':unittest.main()
