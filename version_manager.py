"""Local Git checkpoint manager. No network service or website code changes."""
import argparse
import os
import re
import shutil
import subprocess
from datetime import datetime, timezone, timedelta
from pathlib import Path

ROOT=Path(__file__).resolve().parent
LOG='修改记录.md'

def find_git():
    found=shutil.which('git')
    if found: return found
    candidates=[Path(os.environ.get('ProgramFiles','C:/Program Files'))/'Git/cmd/git.exe',
                Path.home()/'.cache/codex-runtimes/codex-primary-runtime/dependencies/native/git/cmd/git.exe']
    for candidate in candidates:
        if candidate.is_file(): return str(candidate)
    raise RuntimeError('找不到 Git，请安装 Git for Windows 后重新打开。')

def git(*args,root=ROOT):
    result=subprocess.run([find_git(),'-c','core.quotepath=false','-C',str(root),*args],
        capture_output=True,encoding='utf-8',errors='replace',
        creationflags=subprocess.CREATE_NO_WINDOW if os.name=='nt' else 0)
    if result.returncode: raise RuntimeError(result.stderr.strip() or result.stdout.strip() or 'Git 操作失败')
    return result.stdout

def changes(root=ROOT):
    output=git('status','--porcelain=v1','-z','--untracked-files=all',root=root)
    parts=output.split('\0');rows=[];i=0
    while i<len(parts):
        part=parts[i];i+=1
        if not part: continue
        state,name=part[:2],part[3:]
        if 'R' in state or 'C' in state:
            name=parts[i]+' → '+name;i+=1
        rows.append((state,name))
    return rows

def record(message,points,root=ROOT):
    message=message.strip();points=[point.strip() for point in points if point.strip()]
    if not message or not points: raise ValueError('请填写版本标题和至少一条具体修改点。')
    if '\n' in message: raise ValueError('版本标题请使用单行文字。')
    rows=changes(root)
    if not rows: raise ValueError('没有需要保存的文件改动。')
    if git('ls-files','-u',root=root).strip(): raise ValueError('存在未解决的 Git 冲突，请先处理。')
    git('var','GIT_AUTHOR_IDENT',root=root)  # Check identity before changing the log.
    stamp=datetime.now(timezone(timedelta(hours=8))).strftime('%Y-%m-%d %H:%M:%S +08:00')
    path=root/LOG;original=path.read_bytes() if path.exists() else None
    previous=original.decode('utf-8') if original else '# 网站修改记录\n'
    entry='\n## '+stamp+' · '+message+'\n\n'
    entry+='\n'.join('- '+p.replace('\n','\n  ') for p in points)+'\n\n'
    entry+='涉及文件（含本次保存前已有的本地改动）：\n\n'
    entry+='\n'.join('- '+name.replace('\n',' ') for _,name in rows)+'\n'
    # Older Windows builds decoded bytes and applied CRLF conversion again on every save.
    previous=re.sub(r'\r+\n','\n',previous)
    path.write_bytes((previous+entry).encode('utf-8'))
    try:
        git('add','--all',root=root)
        git('commit','-m',message,'-m','\n'.join('- '+p for p in points),root=root)
    except Exception:
        if original is not None:path.write_bytes(original)
        else:path.unlink(missing_ok=True)
        # Do not reset the index: preserve user staging on failure.
        raise
    return git('rev-parse','--short','HEAD',root=root).strip()

def launch():
    import tkinter as tk
    from tkinter import ttk, messagebox, filedialog
    app=tk.Tk();app.title('网站版本管理 · 本地 Git');app.geometry('1080x780');app.minsize(800,650)
    style=ttk.Style();style.configure('TButton',padding=8);style.configure('TLabel',padding=4)
    top=ttk.Frame(app,padding=14);top.pack(fill='x')
    ttk.Label(top,text='网站版本管理',font=('Microsoft YaHei',18,'bold')).pack(anchor='w')
    ttk.Label(top,text=str(ROOT)).pack(anchor='w')
    ttk.Label(top,text='保存版本会记录当前全部文件改动和修改点；不会发布网站，也不会上传到互联网。').pack(anchor='w')
    notebook=ttk.Notebook(app);notebook.pack(fill='both',expand=True,padx=18,pady=8)
    pending=ttk.Frame(notebook,padding=12);history=ttk.Frame(notebook,padding=12)
    notebook.add(pending,text='当前改动 / 保存版本');notebook.add(history,text='版本历史')
    tree=ttk.Treeview(pending,columns=('state','file'),show='headings',height=8)
    tree.heading('state',text='状态');tree.heading('file',text='文件');tree.column('state',width=90,stretch=False);tree.column('file',width=700)
    scroll=ttk.Scrollbar(pending,orient='vertical',command=tree.yview);tree.configure(yscrollcommand=scroll.set)
    scroll.pack(side='right',fill='y');tree.pack(fill='both',expand=True)
    ttk.Label(pending,text='版本标题，例如：更新镀锌丝产品说明').pack(anchor='w',pady=(12,0))
    title=ttk.Entry(pending);title.pack(fill='x')
    ttk.Label(pending,text='具体修改点（每行一条，可填写验证结果和待确认事项）').pack(anchor='w')
    points=tk.Text(pending,height=5,wrap='word',font=('Microsoft YaHei',10));points.pack(fill='x')
    history_text=tk.Text(history,wrap='word',font=('Microsoft YaHei',10));history_text.pack(fill='both',expand=True)
    status=tk.StringVar();ttk.Label(app,textvariable=status).pack(fill='x',padx=18,pady=6)
    buttons=ttk.Frame(app,padding=14);buttons.pack(fill='x')
    def refresh():
        try:
            tree.delete(*tree.get_children());rows=changes()
            for state,name in rows:tree.insert('','end',values=(state,name))
            try:log=git('log','-40','--date=iso-strict','--pretty=format:版本 %h  |  %ad%n标题：%s%n%b','--stat')
            except RuntimeError:log='尚无提交记录。'
            history_text.configure(state='normal');history_text.delete('1.0','end');history_text.insert('1.0',log);history_text.configure(state='disabled')
            status.set(f'当前有 {len(rows)} 个文件待保存。M=修改，??/A=新增，D=删除；历史显示最近 40 个版本。')
        except Exception as e:messagebox.showerror('读取失败',str(e))
    def save():
        if not title.get().strip() or not points.get('1.0','end').strip():
            messagebox.showinfo('请填写修改点','版本标题和具体修改点都需要填写。');return
        if not messagebox.askyesno('保存当前版本','将当前全部改动（包括此前未保存的改动）及修改点保存为一个本地 Git 版本？'):return
        try:
            commit=record(title.get(),points.get('1.0','end').splitlines());title.delete(0,'end');points.delete('1.0','end');refresh()
            messagebox.showinfo('保存成功','已保存版本 '+commit+'，修改点已写入 '+LOG)
        except Exception as e:messagebox.showerror('保存失败',str(e))
    def backup():
        name=filedialog.asksaveasfilename(title='保存版本库备份',initialfile='wire-portal-'+datetime.now().strftime('%Y%m%d-%H%M%S')+'.bundle',defaultextension='.bundle',filetypes=[('Git 版本库备份','*.bundle')])
        if not name:return
        try:
            target=Path(name).resolve()
            if target.is_relative_to(ROOT):raise ValueError('请保存到网站项目以外的目录，避免备份被误纳入版本库。')
            git('bundle','create',str(target),'--all');git('bundle','verify',str(target))
            messagebox.showinfo('备份完成','已导出全部已提交版本。尚未保存的改动不在此备份中。')
        except Exception as e:messagebox.showerror('备份失败',str(e))
    ttk.Button(buttons,text='刷新改动',command=refresh).pack(side='left',padx=5)
    ttk.Button(buttons,text='记录修改点并保存版本',command=save).pack(side='left',padx=5)
    ttk.Button(buttons,text='备份全部已保存版本',command=backup).pack(side='left',padx=5)
    refresh();app.mainloop()

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--record',action='store_true');parser.add_argument('--message',default='');parser.add_argument('--point',action='append',default=[]);args=parser.parse_args()
    if args.record:print('Saved version:',record(args.message,args.point))
    else:launch()
